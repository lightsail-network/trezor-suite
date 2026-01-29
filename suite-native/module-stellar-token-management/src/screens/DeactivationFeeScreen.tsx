import { useCallback } from 'react';
import { View } from 'react-native';

import { useNavigation, useRoute } from '@react-navigation/native';

import { deactivateStellarTokenThunk } from '@suite-common/wallet-core';
import { Box, Text } from '@suite-native/atoms';
import { Icon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';
import {
    AppTabsRoutes,
    RootStackRoutes,
    StackProps,
    StellarManageTokenStackParamList,
    StellarManageTokenStackRoutes,
} from '@suite-native/navigation';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles';

import { StellarFeeScreenContent } from '../components/StellarFeeScreenContent';
import { useStellarFeeScreen } from '../hooks/useStellarFeeScreen';

type RouteProps = StackProps<
    StellarManageTokenStackParamList,
    StellarManageTokenStackRoutes.DeactivationFee
>['route'];

const warningCardStyle = prepareNativeStyle(utils => ({
    backgroundColor: utils.colors.backgroundSurfaceElevation1,
    borderRadius: utils.borders.radii.r12,
}));

export const DeactivationFeeScreen = () => {
    const route = useRoute<RouteProps>();
    const { accountKey, tokenContract } = route.params;
    const navigation = useNavigation();
    const { applyStyle } = useNativeStyles();

    const handleSuccess = useCallback(() => {
        // Navigate to home page after deactivation
        navigation.getParent()?.navigate(RootStackRoutes.AppTabs, {
            screen: AppTabsRoutes.HomeStack,
        });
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
        mode: 'deactivation',
        thunkAction: deactivateStellarTokenThunk,
        onSuccess: handleSuccess,
    });

    if (!account) return null;

    const infoSection = (
        <View style={applyStyle(warningCardStyle)}>
            <Box padding="sp16" flexDirection="row" alignItems="center">
                <Box marginRight="sp12">
                    <Icon name="info" color="iconSubdued" />
                </Box>
                <Box flex={1}>
                    <Text variant="body">
                        <Translation id="moduleStellarToken.deactivationFee.warningText" />
                    </Text>
                </Box>
            </Box>
        </View>
    );

    return (
        <StellarFeeScreenContent
            screenTitleId="moduleStellarToken.screenTitle.deactivateToken"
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
