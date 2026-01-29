import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';

import { TokenDefinitionsRootState, selectCoinDefinitions } from '@suite-common/token-definitions';
import { AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { AccountKey } from '@suite-common/wallet-types';
import { TokenDetailByMint } from '@trezor/blockchain-link-types';
import { getTokenMetadata } from '@trezor/blockchain-link-utils/src/stellar';
import { createLazy } from '@trezor/utils';

export type StellarTokenDefinition = {
    assetCode: string;
    issuer: string;
    name?: string;
    domain?: string;
    rating?: number;
};

// Lazy-loaded token metadata with caching (same pattern as blockchain-link worker)
// Exported for reuse in useStellarTokenInfo
export const lazyTokenMetadata = createLazy(getTokenMetadata);

// Parse a Stellar token contract address into its components
// Format: {assetCode}-{issuerAddress}
const parseContractAddress = (
    contractAddress: string,
    tokenMetadata: TokenDetailByMint | null,
): StellarTokenDefinition | null => {
    // Find the first dash - the asset code is before it, issuer is after
    const dashIndex = contractAddress.indexOf('-');
    if (dashIndex === -1) return null;

    const assetCode = contractAddress.substring(0, dashIndex);
    const issuer = contractAddress.substring(dashIndex + 1);

    // Get name and domain from token metadata if available
    const metadata = tokenMetadata?.[contractAddress];

    return {
        assetCode,
        issuer,
        name: metadata?.name,
        domain: metadata?.home_domain,
        rating: metadata?.rating,
    };
};

export const useInactiveStellarTokens = (accountKey: AccountKey) => {
    const [tokenMetadata, setTokenMetadata] = useState<TokenDetailByMint | null>(
        lazyTokenMetadata.get() ?? null,
    );
    const [isMetadataLoading, setIsMetadataLoading] = useState(!lazyTokenMetadata.get());

    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );

    const coinDefinitions = useSelector((state: TokenDefinitionsRootState) =>
        selectCoinDefinitions(state, 'xlm'),
    );

    const isCoinDefinitionsLoading = coinDefinitions?.isLoading ?? true;

    // Fetch token metadata for names and ratings (uses createLazy for caching)
    useEffect(() => {
        if (!tokenMetadata) {
            setIsMetadataLoading(true);
            lazyTokenMetadata
                .getOrInit()
                .then(setTokenMetadata)
                .catch(() => setTokenMetadata(null))
                .finally(() => setIsMetadataLoading(false));
        }
    }, [tokenMetadata]);

    // Get list of already activated tokens from account
    const activatedTokenContracts = useMemo(() => {
        if (!account?.tokens) return new Set<string>();

        return new Set(account.tokens.map(token => token.contract));
    }, [account?.tokens]);

    // Parse token definitions, filter out already activated tokens, and sort by rating
    const inactiveTokens = useMemo(() => {
        const tokenAddresses = coinDefinitions?.data ?? [];

        return tokenAddresses
            .map(address => parseContractAddress(address, tokenMetadata))
            .filter((token): token is StellarTokenDefinition => {
                if (!token) return false;

                const contractAddress = `${token.assetCode}-${token.issuer}`;

                return !activatedTokenContracts.has(contractAddress);
            })
            .sort((a, b) => {
                // Place tokens without ratings last, otherwise sort high to low
                if (a.rating == null && b.rating == null) return 0;
                if (a.rating == null) return 1;
                if (b.rating == null) return -1;

                return b.rating - a.rating;
            });
    }, [coinDefinitions?.data, activatedTokenContracts, tokenMetadata]);

    const isLoading = isCoinDefinitionsLoading || isMetadataLoading;

    return {
        inactiveTokens,
        isLoading,
    };
};
