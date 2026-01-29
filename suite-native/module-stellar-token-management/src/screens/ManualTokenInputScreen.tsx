import { useCallback, useState } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation, useRoute } from '@react-navigation/native';

import { AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { TokenAddress } from '@suite-common/wallet-types';
import { Box, Button, Card, Input, Text, VStack } from '@suite-native/atoms';
import { Translation, useTranslate } from '@suite-native/intl';
import {
    Screen,
    ScreenHeader,
    StackNavigationProps,
    StackProps,
    StellarManageTokenStackParamList,
    StellarManageTokenStackRoutes,
} from '@suite-native/navigation';
import { isValidAddress, isValidAssetCode } from '@trezor/blockchain-link-utils/src/stellar';

type RouteProps = StackProps<
    StellarManageTokenStackParamList,
    StellarManageTokenStackRoutes.ManualTokenInput
>['route'];

type NavigationProps = StackNavigationProps<
    StellarManageTokenStackParamList,
    StellarManageTokenStackRoutes.ManualTokenInput
>;

export const ManualTokenInputScreen = () => {
    const route = useRoute<RouteProps>();
    const { accountKey } = route.params;
    const navigation = useNavigation<NavigationProps>();
    const { translate } = useTranslate();

    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );

    const [assetCode, setAssetCode] = useState('');
    const [issuerAddress, setIssuerAddress] = useState('');
    const [assetCodeTouched, setAssetCodeTouched] = useState(false);
    const [issuerAddressTouched, setIssuerAddressTouched] = useState(false);

    // Validation
    const isAssetCodeValid = isValidAssetCode(assetCode);
    const isIssuerAddressValid = isValidAddress(issuerAddress);

    const assetCodeError =
        assetCodeTouched && assetCode && !isAssetCodeValid
            ? translate('moduleStellarToken.manualInput.assetCodeError')
            : null;

    const issuerAddressError =
        issuerAddressTouched && issuerAddress && !isIssuerAddressValid
            ? translate('moduleStellarToken.manualInput.issuerAddressError')
            : null;

    const isFormValid = assetCode && issuerAddress && isAssetCodeValid && isIssuerAddressValid;

    const handleAssetCodeChange = useCallback((value: string) => {
        setAssetCode(value.toUpperCase());
    }, []);

    const handleIssuerAddressChange = useCallback((value: string) => {
        setIssuerAddress(value.toUpperCase());
    }, []);

    const handleAssetCodeBlur = useCallback(() => {
        setAssetCodeTouched(true);
    }, []);

    const handleIssuerAddressBlur = useCallback(() => {
        setIssuerAddressTouched(true);
    }, []);

    const handleContinue = useCallback(() => {
        if (!isFormValid) return;

        const tokenContract = `${assetCode}-${issuerAddress}` as TokenAddress;
        navigation.navigate(StellarManageTokenStackRoutes.ActivationFee, {
            accountKey,
            tokenContract,
        });
    }, [accountKey, assetCode, isFormValid, issuerAddress, navigation]);

    if (!account) return null;

    return (
        <Screen
            header={
                <ScreenHeader
                    title={<Translation id="moduleStellarToken.screenTitle.activateToken" />}
                    closeActionType="back"
                />
            }
            footer={
                <Box paddingHorizontal="sp16" paddingBottom="sp16">
                    <Button
                        onPress={handleContinue}
                        isDisabled={!isFormValid}
                        testID="@stellar-token/manual-continue-button"
                    >
                        <Translation id="moduleStellarToken.manualInput.continueButton" />
                    </Button>
                </Box>
            }
        >
            <VStack spacing="sp24">
                <VStack spacing="sp8">
                    <Text variant="titleMedium">
                        <Translation id="moduleStellarToken.manualInput.title" />
                    </Text>
                    <Text variant="body" color="textSubdued">
                        <Translation id="moduleStellarToken.manualInput.subtitle" />
                    </Text>
                </VStack>

                <Card>
                    <VStack spacing="sp16">
                        <VStack spacing="sp8">
                            <Text variant="body">
                                <Translation id="moduleStellarToken.manualInput.assetCode" />
                            </Text>
                            <Input
                                value={assetCode}
                                onChangeText={handleAssetCodeChange}
                                onBlur={handleAssetCodeBlur}
                                placeholder={translate(
                                    'moduleStellarToken.manualInput.assetCodePlaceholder',
                                )}
                                autoCapitalize="characters"
                                maxLength={12}
                                hasError={!!assetCodeError}
                                testID="@stellar-token/asset-code-input"
                            />
                            {assetCodeError && (
                                <Text variant="hint" color="textAlertRed">
                                    {assetCodeError}
                                </Text>
                            )}
                        </VStack>

                        <VStack spacing="sp8">
                            <Text variant="body">
                                <Translation id="moduleStellarToken.tokenDetail.issuerAddress" />
                            </Text>
                            <Input
                                value={issuerAddress}
                                onChangeText={handleIssuerAddressChange}
                                onBlur={handleIssuerAddressBlur}
                                placeholder={translate(
                                    'moduleStellarToken.manualInput.issuerAddressPlaceholder',
                                )}
                                autoCapitalize="characters"
                                multiline
                                hasError={!!issuerAddressError}
                                testID="@stellar-token/issuer-address-input"
                            />
                            {issuerAddressError && (
                                <Text variant="hint" color="textAlertRed">
                                    {issuerAddressError}
                                </Text>
                            )}
                        </VStack>
                    </VStack>
                </Card>
            </VStack>
        </Screen>
    );
};
