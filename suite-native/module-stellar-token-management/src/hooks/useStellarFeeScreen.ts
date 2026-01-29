import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { isFulfilled } from '@reduxjs/toolkit';

import {
    AccountsRootState,
    DeviceRootState,
    FeesRootState,
    fetchAndUpdateAccountThunk,
    selectAccountByKey,
    selectConvertedNetworkFeeInfo,
    selectConvertedNetworkFeeLevelTimeEstimate,
    selectDeviceButtonRequestsCodes,
    selectIsDeviceConnectedAndAuthorized,
    useFetchFeesOnce,
    useRefetchFees,
} from '@suite-common/wallet-core';
import { FeeLevelLabel, TokenAddress } from '@suite-common/wallet-types';
import { useAlert } from '@suite-native/alerts';
import { useBottomSheetModal } from '@suite-native/atoms';
import { useConfirmOnTrezorController } from '@suite-native/device';
import { useTranslate } from '@suite-native/intl';
import {
    AuthorizeDeviceStackRoutes,
    RootStackParamList,
    RootStackRoutes,
    StackToStackCompositeNavigationProps,
    StellarManageTokenStackParamList,
    StellarManageTokenStackRoutes,
} from '@suite-native/navigation';
import { BASE_INFO } from '@trezor/blockchain-link-utils/src/stellar';
import { BigNumber } from '@trezor/utils';

import { useStellarTokenInfo } from './useStellarTokenInfo';

/** Default fee in stroops when network fee info is not available */
export const STELLAR_DEFAULT_FEE_STROOPS = '100';

export type StellarFeeScreenMode = 'activation' | 'deactivation';

// Navigation type that allows navigating between different stacks
type StellarFeeNavigationProps = StackToStackCompositeNavigationProps<
    StellarManageTokenStackParamList,
    StellarManageTokenStackRoutes.ActivationFee | StellarManageTokenStackRoutes.DeactivationFee,
    RootStackParamList
>;

type UseStellarFeeScreenParams = {
    accountKey: string;
    tokenContract: TokenAddress;
    mode: StellarFeeScreenMode;
    thunkAction: (params: {
        account: NonNullable<ReturnType<typeof selectAccountByKey>>;
        contractAddress: string;
        selectedFee: string;
        customFeePerUnit?: string;
    }) => any;
    onSuccess: () => void;
};

export const useStellarFeeScreen = ({
    accountKey,
    tokenContract,
    mode,
    thunkAction,
    onSuccess,
}: UseStellarFeeScreenParams) => {
    const dispatch = useDispatch();
    const navigation = useNavigation<StellarFeeNavigationProps>();
    const { showAlert } = useAlert();
    const { translate } = useTranslate();

    // Confirm on Trezor controller
    const { revealConfirmOnTrezorSheet, confirmOnTrezorRef, closeSheet } =
        useConfirmOnTrezorController();

    const {
        bottomSheetRef: tokenDetailRef,
        openModal: openTokenDetail,
        closeModal: closeTokenDetail,
    } = useBottomSheetModal();
    const {
        bottomSheetRef: customFeeRef,
        openModal: openCustomFee,
        closeModal: closeCustomFee,
    } = useBottomSheetModal();

    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );

    const feeInfo = useSelector((state: FeesRootState) =>
        selectConvertedNetworkFeeInfo(state, account?.symbol),
    );

    const normalFeeTimeEstimate = useSelector((state: FeesRootState) =>
        selectConvertedNetworkFeeLevelTimeEstimate(state, account?.symbol, 'normal'),
    );

    // Device button request for confirm on Trezor
    const buttonRequestCodes = useSelector((state: DeviceRootState) =>
        selectDeviceButtonRequestsCodes(state),
    );
    const hasButtonRequest = buttonRequestCodes.length > 0;

    // Check if device is connected and authorized
    const isDeviceConnectedAndAuthorized = useSelector((state: DeviceRootState) =>
        selectIsDeviceConnectedAndAuthorized(state),
    );

    // Ref to track if we have a pending sign operation after device connection
    const pendingSignRef = useRef(false);

    // Fetch fees on mount and refetch periodically
    useFetchFeesOnce({ networkSymbol: account?.symbol });
    useRefetchFees({ networkSymbol: account?.symbol });

    const { tokenInfo } = useStellarTokenInfo(tokenContract);

    const [selectedFee, setSelectedFee] = useState<FeeLevelLabel>('normal');
    const [customFeeValue, setCustomFeeValue] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    // Track if we're waiting for device confirmation
    const [isWaitingForDevice, setIsWaitingForDevice] = useState(false);

    // Get fee level info
    const normalFeeLevel = useMemo(
        () => feeInfo?.levels.find(level => level.label === 'normal'),
        [feeInfo],
    );

    // Fee in stroops (from network or custom)
    const feeInStroops = useMemo(() => {
        if (selectedFee === 'custom' && customFeeValue) {
            return customFeeValue;
        }

        return normalFeeLevel?.feePerUnit ?? STELLAR_DEFAULT_FEE_STROOPS;
    }, [selectedFee, customFeeValue, normalFeeLevel]);

    // Normal fee in stroops (for display when custom is selected)
    const normalFeeInStroops = normalFeeLevel?.feePerUnit ?? STELLAR_DEFAULT_FEE_STROOPS;

    // Check if balance is sufficient for activation (need fee + BASE_RESERVE for new trustline)
    const insufficientBalanceInfo = useMemo(() => {
        if (mode !== 'activation' || !account) {
            return null;
        }
        const availableBalance = BigNumber(account.availableBalance);
        const requiredAmount = BigNumber(feeInStroops).plus(BASE_INFO.BASE_RESERVE);

        if (availableBalance.lt(requiredAmount)) {
            return {
                required: requiredAmount.toString(),
                available: availableBalance.toString(),
            };
        }

        return null;
    }, [mode, account, feeInStroops]);

    // Get display values from tokenInfo
    const assetCode = tokenInfo?.assetCode ?? '';
    const tokenName = tokenInfo?.name ?? assetCode;
    const issuerDomain =
        tokenInfo?.domain ?? translate('moduleStellarToken.tokenDetail.unknownIssuer');
    const issuerAddress = tokenInfo?.issuer ?? '';

    // Only show token-specific icon if it's a known token (has name or domain from definitions)
    // Otherwise, show the Stellar network icon as fallback
    const isKnownToken = !!(tokenInfo?.name || tokenInfo?.domain);
    const iconContractAddress = isKnownToken ? tokenContract : undefined;

    // Show/hide confirm on Trezor sheet based on device button request
    useEffect(() => {
        if (hasButtonRequest && isWaitingForDevice) {
            revealConfirmOnTrezorSheet();
        } else if (!hasButtonRequest && isWaitingForDevice) {
            // Device confirmation is done, close the sheet immediately
            closeSheet();
        }
    }, [hasButtonRequest, isWaitingForDevice, revealConfirmOnTrezorSheet, closeSheet]);

    const handleSelectCustom = useCallback(() => {
        // Set custom fee to current network fee when opening bottom sheet
        if (normalFeeLevel?.feePerUnit) {
            setCustomFeeValue(normalFeeLevel.feePerUnit);
        }
        openCustomFee();
    }, [openCustomFee, normalFeeLevel?.feePerUnit]);

    const handleCustomFeeSubmit = useCallback(() => {
        if (customFeeValue && parseInt(customFeeValue, 10) > 0) {
            setSelectedFee('custom');
            closeCustomFee();
        }
    }, [customFeeValue, closeCustomFee]);

    const handleCancelCustomFee = useCallback(() => {
        setSelectedFee('normal');
    }, []);

    const handleCancel = useCallback(() => {
        closeSheet();
        navigation.goBack();
    }, [closeSheet, navigation]);

    const errorTitleKey =
        mode === 'activation'
            ? 'moduleStellarToken.networkFee.activationFailed'
            : 'moduleStellarToken.deactivationFee.deactivationFailed';

    const errorDescriptionKey =
        mode === 'activation'
            ? 'moduleStellarToken.networkFee.activationFailedDescription'
            : 'moduleStellarToken.deactivationFee.deactivationFailedDescription';

    const cancelNavigationScreen =
        mode === 'activation'
            ? StellarManageTokenStackRoutes.ActivationFee
            : StellarManageTokenStackRoutes.DeactivationFee;

    // Execute the actual signing operation
    const executeSign = useCallback(async () => {
        if (!account) return;

        setIsWaitingForDevice(true);

        try {
            const thunkParams: {
                account: typeof account;
                contractAddress: string;
                selectedFee: string;
                customFeePerUnit?: string;
            } = {
                account,
                contractAddress: tokenContract,
                selectedFee,
            };

            if (selectedFee === 'custom' && customFeeValue) {
                thunkParams.customFeePerUnit = customFeeValue;
            }

            const result = await dispatch(thunkAction(thunkParams));

            setIsWaitingForDevice(false);

            if (isFulfilled(result)) {
                // Refresh account data
                // Note: Using `as any` because useDispatch returns Dispatch<UnknownAction>
                // while fetchAndUpdateAccountThunk returns AsyncThunkAction
                (dispatch as any)(fetchAndUpdateAccountThunk({ accountKey }));

                // Execute success callback
                onSuccess();
            } else {
                const errorMessage =
                    (result.payload as { message?: string })?.message ||
                    translate(errorDescriptionKey);
                showAlert({
                    title: translate(errorTitleKey),
                    description: errorMessage,
                    primaryButtonTitle: 'OK',
                });
            }
        } catch {
            setIsWaitingForDevice(false);
            showAlert({
                title: translate(errorTitleKey),
                description: translate('moduleStellarToken.networkFee.unexpectedError'),
                primaryButtonTitle: 'OK',
            });
        } finally {
            setIsSubmitting(false);
        }
    }, [
        account,
        accountKey,
        customFeeValue,
        dispatch,
        errorDescriptionKey,
        errorTitleKey,
        onSuccess,
        selectedFee,
        showAlert,
        thunkAction,
        tokenContract,
        translate,
    ]);

    // When screen regains focus after device connection, execute pending sign
    useFocusEffect(
        useCallback(() => {
            if (pendingSignRef.current && isDeviceConnectedAndAuthorized) {
                // Immediately set to false to prevent re-entry (same pattern as TradingExchangePreviewScreen)
                pendingSignRef.current = false;
                executeSign();
            }
        }, [isDeviceConnectedAndAuthorized, executeSign]),
    );

    const handleReviewAndSign = useCallback(() => {
        if (!account) return;

        setIsSubmitting(true);
        pendingSignRef.current = true;

        // Navigate to device connection guard - it will show connect screen if needed,
        // or go back immediately if device is already connected
        navigation.navigate(RootStackRoutes.AuthorizeDeviceStack, {
            screen: AuthorizeDeviceStackRoutes.DeviceConnectionGuard,
            params: {
                onCancelNavigationTarget: {
                    name: RootStackRoutes.StellarManageTokenStack,
                    params: {
                        screen: cancelNavigationScreen,
                        params: { accountKey, tokenContract },
                    },
                },
            },
        });
    }, [account, accountKey, cancelNavigationScreen, navigation, tokenContract]);

    return {
        // State
        account,
        selectedFee,
        customFeeValue,
        isSubmitting,
        feeInStroops,
        normalFeeInStroops,
        normalFeeLevel,
        normalFeeTimeEstimate,
        insufficientBalanceInfo,

        // Token info
        assetCode,
        tokenName,
        issuerDomain,
        issuerAddress,
        iconContractAddress,

        // Bottom sheet refs and controls
        tokenDetailRef,
        openTokenDetail,
        closeTokenDetail,
        customFeeRef,
        closeCustomFee,
        confirmOnTrezorRef,

        // Handlers
        setCustomFeeValue,
        handleSelectCustom,
        handleCustomFeeSubmit,
        handleCancelCustomFee,
        handleCancel,
        handleReviewAndSign,
    };
};
