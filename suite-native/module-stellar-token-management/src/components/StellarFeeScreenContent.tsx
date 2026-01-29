import React, { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
    interpolateColor,
    useAnimatedStyle,
    useDerivedValue,
    withTiming,
} from 'react-native-reanimated';

import { NetworkSymbol } from '@suite-common/wallet-config';
import { FeeLevelLabel, TokenAddress } from '@suite-common/wallet-types';
import { formatNetworkAmount, getFeeUnits } from '@suite-common/wallet-utils';
import {
    BottomSheetModal,
    BottomSheetModalRef,
    Box,
    Button,
    Card,
    HStack,
    Hint,
    InlineAlertBox,
    Input,
    Text,
    VStack,
} from '@suite-native/atoms';
import { BottomSheetControlProps, ConfirmOnTrezorWrapper } from '@suite-native/device';
import { CryptoAmountFormatter, CryptoToFiatAmountFormatter } from '@suite-native/formatters';
import { CryptoIcon, Icon } from '@suite-native/icons';
import { Translation, useTranslate } from '@suite-native/intl';
import { ScreenHeader } from '@suite-native/navigation';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles';

import { STELLAR_DEFAULT_FEE_STROOPS } from '../hooks/useStellarFeeScreen';

const tokenCardStyle = prepareNativeStyle(utils => ({
    borderWidth: 1,
    borderColor: utils.colors.borderElevation1,
    borderRadius: utils.borders.radii.r12,
}));

const feeCardStyle = prepareNativeStyle(utils => ({
    borderWidth: utils.borders.widths.large,
    borderColor: utils.colors.borderElevation0,
    borderRadius: utils.borders.radii.r16,
    backgroundColor: utils.colors.backgroundSurfaceElevation1,
    overflow: 'hidden',
}));

type StellarFeeScreenContentProps = {
    // Screen info
    screenTitleId: 'moduleStellarToken.screenTitle.activateToken' | 'moduleStellarToken.screenTitle.deactivateToken';
    infoSection: ReactNode;

    // Token info
    tokenName: string;
    assetCode: string;
    issuerDomain: string;
    issuerAddress: string;
    iconContractAddress: TokenAddress | undefined;

    // Fee info
    selectedFee: FeeLevelLabel;
    customFeeValue: string;
    feeInStroops: string;
    normalFeeInStroops: string;
    normalFeePerUnit: string | undefined;
    normalFeeTimeEstimate: string | null;
    isSubmitting: boolean;

    // Balance validation (only for activation)
    insufficientBalanceInfo?: { required: string; available: string } | null;
    networkSymbol?: NetworkSymbol;

    // Bottom sheet refs
    tokenDetailRef: BottomSheetModalRef;
    customFeeRef: BottomSheetModalRef;
    confirmOnTrezorRef: React.Ref<BottomSheetControlProps>;

    // Handlers
    onTokenDetailOpen: () => void;
    onTokenDetailClose: () => void;
    onCustomFeeOpen: () => void;
    onCustomFeeClose: () => void;
    onCustomFeeValueChange: (value: string) => void;
    onCustomFeeSubmit: () => void;
    onCancelCustomFee: () => void;
    onCancel: () => void;
    onReviewAndSign: () => void;
};

export const StellarFeeScreenContent = ({
    screenTitleId,
    infoSection,
    tokenName,
    assetCode,
    issuerDomain,
    issuerAddress,
    iconContractAddress,
    selectedFee,
    customFeeValue,
    feeInStroops,
    normalFeeInStroops,
    normalFeePerUnit,
    normalFeeTimeEstimate,
    isSubmitting,
    insufficientBalanceInfo,
    networkSymbol,
    tokenDetailRef,
    customFeeRef,
    confirmOnTrezorRef,
    onTokenDetailOpen,
    onTokenDetailClose,
    onCustomFeeOpen,
    onCustomFeeClose,
    onCustomFeeValueChange,
    onCustomFeeSubmit,
    onCancelCustomFee,
    onCancel,
    onReviewAndSign,
}: StellarFeeScreenContentProps) => {
    const { applyStyle, utils } = useNativeStyles();
    const { translate } = useTranslate();
    const feeUnits = getFeeUnits('stellar');

    // Animation for fee card selection
    const normalBorderValue = useDerivedValue(
        () => (selectedFee === 'normal' ? withTiming(1) : withTiming(0)),
        [selectedFee],
    );

    const normalAnimatedStyle = useAnimatedStyle(() => ({
        borderColor: interpolateColor(
            normalBorderValue.value,
            [0, 1],
            [utils.colors.borderElevation0, utils.colors.backgroundSecondaryDefault],
        ),
    }));

    return (
        <ConfirmOnTrezorWrapper
            isManualControlEnabled
            controlRef={confirmOnTrezorRef}
            closeActionType="back"
            closeAction={onCancel}
            defaultHeader={
                <ScreenHeader
                    title={<Translation id={screenTitleId} />}
                    closeActionType="back"
                />
            }
        >
            <Box flex={1} justifyContent="space-between">
                <VStack spacing="sp16">
                    {/* Token Info Card */}
                    <Pressable onPress={onTokenDetailOpen}>
                        <View style={applyStyle(tokenCardStyle)}>
                            <Card noPadding>
                                <Box padding="sp16">
                                    <Box
                                        flexDirection="row"
                                        justifyContent="space-between"
                                        alignItems="center"
                                    >
                                        <VStack spacing="sp8">
                                            <Text variant="highlight">
                                                <Translation id="moduleStellarToken.networkFee.token" />
                                            </Text>
                                            <Text variant="highlight">
                                                <Translation id="moduleStellarToken.tokenDetail.issuer" />
                                            </Text>
                                        </VStack>
                                        <Box flexDirection="row" alignItems="center">
                                            <VStack spacing="sp8" alignItems="flex-end">
                                                <Box flexDirection="row" alignItems="center">
                                                    <CryptoIcon
                                                        symbol="xlm"
                                                        contractAddress={iconContractAddress}
                                                        size="extraSmall"
                                                    />
                                                    <Box marginLeft="sp8">
                                                        <Text variant="body">{tokenName}</Text>
                                                    </Box>
                                                </Box>
                                                <Text variant="body">{issuerDomain}</Text>
                                            </VStack>
                                            <Box marginLeft="sp12">
                                                <Icon name="caretDown" color="iconSubdued" />
                                            </Box>
                                        </Box>
                                    </Box>
                                </Box>
                            </Card>
                        </View>
                    </Pressable>

                    {/* Info Section (Reserve info for activation, Warning for deactivation) */}
                    {infoSection}

                    {/* Insufficient Balance Warning */}
                    {insufficientBalanceInfo && networkSymbol && (
                        <InlineAlertBox
                            variant="warning"
                            title={
                                <Translation
                                    id="moduleStellarToken.networkFee.insufficientBalance"
                                    values={{
                                        required: formatNetworkAmount(
                                            insufficientBalanceInfo.required,
                                            networkSymbol,
                                            true,
                                        ),
                                        available: formatNetworkAmount(
                                            insufficientBalanceInfo.available,
                                            networkSymbol,
                                            true,
                                        ),
                                    }}
                                />
                            }
                        />
                    )}

                    {/* Transaction Fee Section */}
                    <VStack spacing="sp12">
                        <Text variant="titleSmall">
                            <Translation id="moduleStellarToken.networkFee.transactionFee" />
                        </Text>
                        <Text variant="body">
                            <Translation id="moduleStellarToken.networkFee.transactionFeeDescription" />
                        </Text>

                        {selectedFee === 'normal' ? (
                            <>
                                {/* Normal Fee Option */}
                                <Animated.View
                                    style={[applyStyle(feeCardStyle), normalAnimatedStyle]}
                                >
                                    <Box padding="sp16">
                                        <Box
                                            flexDirection="row"
                                            justifyContent="space-between"
                                            alignItems="center"
                                        >
                                            <Box flex={1}>
                                                <Box flexDirection="row" alignItems="center">
                                                    <Text variant="highlight">
                                                        <Translation id="moduleStellarToken.feeOption.normal" />
                                                    </Text>
                                                    <Text variant="hint" color="textSubdued">
                                                        {' · '}
                                                        {normalFeePerUnit ?? STELLAR_DEFAULT_FEE_STROOPS} {feeUnits}
                                                    </Text>
                                                </Box>
                                                {normalFeeTimeEstimate && (
                                                    <Text variant="hint" color="textSubdued">
                                                        {`~ ${normalFeeTimeEstimate}`}
                                                    </Text>
                                                )}
                                            </Box>
                                            <VStack alignItems="flex-end" spacing="sp4">
                                                <CryptoToFiatAmountFormatter
                                                    value={normalFeeInStroops}
                                                    symbol="xlm"
                                                    variant="body"
                                                    color="textDefault"
                                                />
                                                <CryptoAmountFormatter
                                                    value={normalFeeInStroops}
                                                    symbol="xlm"
                                                    variant="hint"
                                                    color="textSubdued"
                                                    isBalance={false}
                                                    adjustsFontSizeToFit
                                                    numberOfLines={1}
                                                />
                                            </VStack>
                                        </Box>
                                    </Box>
                                </Animated.View>

                                {/* Add Custom Fee Button */}
                                <Box alignSelf="center">
                                    <Button
                                        colorScheme="tertiaryElevation0"
                                        size="small"
                                        viewLeft={<Icon name="plus" size="mediumLarge" />}
                                        onPress={onCustomFeeOpen}
                                        testID="@stellar-token/add-custom-fee-button"
                                    >
                                        <Translation id="moduleStellarToken.networkFee.addCustomFee" />
                                    </Button>
                                </Box>
                            </>
                        ) : (
                            /* Custom Fee Card with Cancel/Edit buttons */
                            <Card>
                                <VStack spacing="sp16">
                                    <HStack
                                        flex={1}
                                        justifyContent="space-between"
                                        alignItems="center"
                                    >
                                        <Box flex={1}>
                                            <Box flexDirection="row" alignItems="center">
                                                <Text variant="highlight">
                                                    <Translation id="moduleStellarToken.feeOption.custom" />
                                                </Text>
                                                <Text variant="hint" color="textSubdued">
                                                    {' · '}
                                                    {customFeeValue} {feeUnits}
                                                </Text>
                                            </Box>
                                        </Box>
                                        <VStack alignItems="flex-end" spacing="sp4">
                                            <CryptoToFiatAmountFormatter
                                                value={feeInStroops}
                                                symbol="xlm"
                                                variant="body"
                                                color="textDefault"
                                            />
                                            <CryptoAmountFormatter
                                                value={feeInStroops}
                                                symbol="xlm"
                                                variant="hint"
                                                color="textSubdued"
                                                isBalance={false}
                                                adjustsFontSizeToFit
                                                numberOfLines={1}
                                            />
                                        </VStack>
                                    </HStack>
                                    <HStack flex={1} justifyContent="space-between">
                                        <Box flex={1}>
                                            <Button
                                                onPress={onCancelCustomFee}
                                                colorScheme="redElevation1"
                                            >
                                                <Translation id="generic.buttons.cancel" />
                                            </Button>
                                        </Box>
                                        <Box flex={2}>
                                            <Button
                                                onPress={onCustomFeeOpen}
                                                colorScheme="tertiaryElevation1"
                                            >
                                                <Translation id="generic.buttons.edit" />
                                            </Button>
                                        </Box>
                                    </HStack>
                                </VStack>
                            </Card>
                        )}
                    </VStack>
                </VStack>

                {/* Footer Button */}
                <Box paddingBottom="sp16">
                    <Button
                        onPress={onReviewAndSign}
                        isLoading={isSubmitting}
                        isDisabled={isSubmitting || !!insufficientBalanceInfo}
                        testID="@stellar-token/review-and-sign-button"
                    >
                        <Translation id="moduleStellarToken.networkFee.reviewAndSign" />
                    </Button>
                </Box>
            </Box>

            {/* Token Detail Bottom Sheet */}
            <BottomSheetModal ref={tokenDetailRef} onDismiss={onTokenDetailClose}>
                <VStack spacing="sp16" paddingHorizontal="sp16">
                    <Box flexDirection="row" alignItems="center">
                        <Box marginRight="sp12">
                            <CryptoIcon
                                symbol="xlm"
                                contractAddress={iconContractAddress}
                                size="large"
                            />
                        </Box>
                        <VStack>
                            <Text variant="body">{tokenName}</Text>
                            <Text variant="hint" color="textSubdued">
                                {assetCode}
                            </Text>
                        </VStack>
                    </Box>

                    <VStack spacing="sp12">
                        <VStack spacing="sp4">
                            <Text variant="highlight">
                                <Translation id="moduleStellarToken.tokenDetail.issuer" />
                            </Text>
                            <Text variant="body">{issuerDomain}</Text>
                        </VStack>

                        <VStack spacing="sp4">
                            <Text variant="highlight">
                                <Translation id="moduleStellarToken.tokenDetail.issuerAddress" />
                            </Text>
                            <Text variant="body">{issuerAddress}</Text>
                        </VStack>
                    </VStack>

                    <Button colorScheme="primary" onPress={onTokenDetailClose}>
                        <Translation id="generic.buttons.goBack" />
                    </Button>
                </VStack>
            </BottomSheetModal>

            {/* Custom Fee Bottom Sheet */}
            <BottomSheetModal
                ref={customFeeRef}
                onDismiss={onCustomFeeClose}
                title={<Translation id="transactionManagement.fees.custom.bottomSheet.title" />}
                isCloseDisplayed
            >
                <VStack marginTop="sp24" spacing="sp24">
                    <VStack spacing="sp8">
                        <Input
                            value={customFeeValue}
                            onChangeText={onCustomFeeValueChange}
                            keyboardType="number-pad"
                            label={translate(
                                'transactionManagement.fees.custom.bottomSheet.label.feeRate',
                            )}
                            rightIcon={<Text color="textSubdued">{feeUnits}</Text>}
                            asBottomSheetInput
                            testID="@stellar-token/custom-fee-input"
                        />
                        <Hint variant="info">
                            <Translation
                                id="transactionManagement.fees.custom.bottomSheet.minimumLabel"
                                values={{ feePerUnit: `${STELLAR_DEFAULT_FEE_STROOPS} ${feeUnits}` }}
                            />
                        </Hint>
                    </VStack>

                    <HStack flex={1} justifyContent="space-between" alignItems="center">
                        <Text variant="highlight">
                            <Translation id="transactionManagement.fees.custom.bottomSheet.total" />
                        </Text>
                        <VStack alignItems="flex-end">
                            <CryptoToFiatAmountFormatter
                                value={customFeeValue || '0'}
                                symbol="xlm"
                            />
                            <CryptoAmountFormatter
                                value={customFeeValue || '0'}
                                symbol="xlm"
                                variant="body"
                                isBalance={false}
                            />
                        </VStack>
                    </HStack>
                </VStack>
                <Box marginTop="sp16">
                    <Button
                        onPress={onCustomFeeSubmit}
                        isDisabled={!customFeeValue || parseInt(customFeeValue, 10) <= 0}
                    >
                        <Translation id="transactionManagement.fees.custom.bottomSheet.confirmButton" />
                    </Button>
                </Box>
            </BottomSheetModal>
        </ConfirmOnTrezorWrapper>
    );
};
