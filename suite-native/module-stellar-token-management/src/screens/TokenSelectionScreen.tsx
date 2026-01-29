import { useCallback, useMemo, useState } from 'react';
import { FlatList } from 'react-native';
import { useSelector } from 'react-redux';

import { useNavigation, useRoute } from '@react-navigation/native';

import { AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { TokenAddress } from '@suite-common/wallet-types';
import { Box, Button, Card, Loader, SearchInput, Text, VStack } from '@suite-native/atoms';
import { Translation, useTranslate } from '@suite-native/intl';
import {
    Screen,
    ScreenHeader,
    StackNavigationProps,
    StackProps,
    StellarManageTokenStackParamList,
    StellarManageTokenStackRoutes,
} from '@suite-native/navigation';

import { TokenListItem } from '../components/TokenListItem';
import { StellarTokenDefinition, useInactiveStellarTokens } from '../hooks/useInactiveStellarTokens';

type RouteProps = StackProps<
    StellarManageTokenStackParamList,
    StellarManageTokenStackRoutes.TokenSelection
>['route'];

type NavigationProps = StackNavigationProps<
    StellarManageTokenStackParamList,
    StellarManageTokenStackRoutes.TokenSelection
>;

const keyExtractor = (item: StellarTokenDefinition) => `${item.assetCode}-${item.issuer}`;

export const TokenSelectionScreen = () => {
    const route = useRoute<RouteProps>();
    const { accountKey } = route.params;
    const navigation = useNavigation<NavigationProps>();
    const { translate } = useTranslate();

    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );
    const { inactiveTokens, isLoading } = useInactiveStellarTokens(accountKey);

    const [searchQuery, setSearchQuery] = useState('');

    const filteredTokens = useMemo(() => {
        if (!searchQuery) return inactiveTokens;

        const query = searchQuery.toLowerCase();

        return inactiveTokens.filter(
            token =>
                token.assetCode.toLowerCase().includes(query) ||
                token.name?.toLowerCase().includes(query) ||
                token.issuer.toLowerCase().includes(query),
        );
    }, [inactiveTokens, searchQuery]);

    const navigateToActivationFee = useCallback(
        (tokenContract: TokenAddress) => {
            navigation.navigate(StellarManageTokenStackRoutes.ActivationFee, {
                accountKey,
                tokenContract,
            });
        },
        [accountKey, navigation],
    );

    const handleTokenPress = useCallback(
        (token: StellarTokenDefinition) => {
            const tokenContract = `${token.assetCode}-${token.issuer}` as TokenAddress;
            navigateToActivationFee(tokenContract);
        },
        [navigateToActivationFee],
    );

    const handleManualActivate = useCallback(() => {
        navigation.navigate(StellarManageTokenStackRoutes.ManualTokenInput, {
            accountKey,
        });
    }, [accountKey, navigation]);

    const renderItem = useCallback(
        ({ item }: { item: StellarTokenDefinition }) => (
            <TokenListItem
                assetCode={item.assetCode}
                issuer={item.issuer}
                name={item.name}
                onPress={() => handleTokenPress(item)}
            />
        ),
        [handleTokenPress],
    );

    if (!account) return null;

    return (
        <Screen
            header={
                <ScreenHeader
                    title={<Translation id="moduleStellarToken.screenTitle.activateToken" />}
                    closeActionType="back"
                />
            }
            isScrollable={false}
        >
            <VStack spacing="sp16" flex={1}>
                <VStack spacing="sp8">
                    <Text variant="titleMedium">
                        <Translation id="moduleStellarToken.tokenSelection.title" />
                    </Text>
                    <Text variant="body" color="textSubdued">
                        <Translation id="moduleStellarToken.tokenSelection.subtitle" />
                    </Text>
                </VStack>

                <SearchInput
                    onChange={setSearchQuery}
                    placeholder={translate('moduleStellarToken.tokenSelection.searchPlaceholder')}
                />

                <Box flex={1}>
                    {isLoading ? (
                        <Box flex={1} alignItems="center" justifyContent="center">
                            <Loader />
                        </Box>
                    ) : (
                        <Card noPadding>
                            <FlatList
                                data={filteredTokens}
                                renderItem={renderItem}
                                keyExtractor={keyExtractor}
                                showsVerticalScrollIndicator={false}
                                ListEmptyComponent={
                                    <Box padding="sp16" alignItems="center">
                                        <Text variant="body" color="textSubdued">
                                            <Translation id="moduleStellarToken.tokenSelection.noResults" />
                                        </Text>
                                    </Box>
                                }
                            />
                        </Card>
                    )}
                </Box>

                <Button
                    colorScheme="tertiaryElevation0"
                    viewLeft="plus"
                    onPress={handleManualActivate}
                    testID="@stellar-token/activate-manually-button"
                >
                    <Translation id="moduleStellarToken.tokenSelection.activateManually" />
                </Button>
            </VStack>
        </Screen>
    );
};
