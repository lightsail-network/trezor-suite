import { useCallback } from 'react';

import { useNavigation, useRoute } from '@react-navigation/native';

import { activateStellarTokenThunk } from '@suite-common/wallet-core';
import { Text } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { Link } from '@suite-native/link';
import {
    StackProps,
    StellarManageTokenStackParamList,
    StellarManageTokenStackRoutes,
} from '@suite-native/navigation';
import { HELP_CENTER_XLM_URL } from '@trezor/urls';

import { StellarFeeScreenContent } from '../components/StellarFeeScreenContent';
import { useStellarFeeScreen } from '../hooks/useStellarFeeScreen';

type RouteProps = StackProps<
    StellarManageTokenStackParamList,
    StellarManageTokenStackRoutes.ActivationFee
>['route'];

export const ActivationFeeScreen = () => {
    const route = useRoute<RouteProps>();
    const { accountKey, tokenContract } = route.params;
    const navigation = useNavigation();

    const handleSuccess = useCallback(() => {
        // Navigate back to account detail
        navigation.getParent()?.goBack();
    }, [navigation]);

    const {
        account,
        selectedFee,
        customFeeValue,
        isSubmitting,
        feeInStroops,
        normalFeeInStroops,
        normalFeeLevel,
        normalFeeTimeEstimate,
        insufficientBalanceInfo,
        assetCode,
        tokenName,
        issuerDomain,
        issuerAddress,
        iconContractAddress,
        tokenDetailRef,
        openTokenDetail,
        closeTokenDetail,
        customFeeRef,
        closeCustomFee,
        confirmOnTrezorRef,
        setCustomFeeValue,
        handleSelectCustom,
        handleCustomFeeSubmit,
        handleCancelCustomFee,
        handleCancel,
        handleReviewAndSign,
    } = useStellarFeeScreen({
        accountKey,
        tokenContract,
        mode: 'activation',
        thunkAction: activateStellarTokenThunk,
        onSuccess: handleSuccess,
    });

    if (!account) return null;

    const infoSection = (
        <Text variant="body" color="textSubdued">
            <Translation
                id="moduleStellarToken.networkFee.reserveInfo"
                values={{
                    link: chunks => (
                        <Link
                            href={HELP_CENTER_XLM_URL}
                            label={chunks}
                            isUnderlined
                            textColor="textSubdued"
                            textPressedColor="textSubdued"
                            textVariant="body"
                        />
                    ),
                }}
            />
        </Text>
    );

    return (
        <StellarFeeScreenContent
            screenTitleId="moduleStellarToken.screenTitle.activateToken"
            infoSection={infoSection}
            tokenName={tokenName}
            assetCode={assetCode}
            issuerDomain={issuerDomain}
            issuerAddress={issuerAddress}
            iconContractAddress={iconContractAddress}
            selectedFee={selectedFee}
            customFeeValue={customFeeValue}
            feeInStroops={feeInStroops}
            normalFeeInStroops={normalFeeInStroops}
            normalFeePerUnit={normalFeeLevel?.feePerUnit}
            normalFeeTimeEstimate={normalFeeTimeEstimate}
            isSubmitting={isSubmitting}
            insufficientBalanceInfo={insufficientBalanceInfo}
            networkSymbol={account.symbol}
            tokenDetailRef={tokenDetailRef}
            customFeeRef={customFeeRef}
            confirmOnTrezorRef={confirmOnTrezorRef}
            onTokenDetailOpen={openTokenDetail}
            onTokenDetailClose={closeTokenDetail}
            onCustomFeeOpen={handleSelectCustom}
            onCustomFeeClose={closeCustomFee}
            onCustomFeeValueChange={setCustomFeeValue}
            onCustomFeeSubmit={handleCustomFeeSubmit}
            onCancelCustomFee={handleCancelCustomFee}
            onCancel={handleCancel}
            onReviewAndSign={handleReviewAndSign}
        />
    );
};
