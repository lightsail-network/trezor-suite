import { useEffect, useState } from 'react';

import { TokenAddress } from '@suite-common/wallet-types';

import { StellarTokenDefinition, lazyTokenMetadata } from './useInactiveStellarTokens';

export const useStellarTokenInfo = (tokenContract: TokenAddress) => {
    const [tokenInfo, setTokenInfo] = useState<StellarTokenDefinition | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const loadTokenInfo = async () => {
            setIsLoading(true);

            // Parse token contract
            const dashIndex = tokenContract.indexOf('-');
            if (dashIndex === -1) {
                setIsLoading(false);

                return;
            }

            const assetCode = tokenContract.substring(0, dashIndex);
            const issuer = tokenContract.substring(dashIndex + 1);

            // Fetch token metadata (uses createLazy for caching)
            try {
                const tokenMetadata = await lazyTokenMetadata.getOrInit();
                const metadata = tokenMetadata?.[tokenContract];

                setTokenInfo({
                    assetCode,
                    issuer,
                    name: metadata?.name,
                    domain: metadata?.home_domain,
                    rating: metadata?.rating,
                });
            } catch {
                setTokenInfo({
                    assetCode,
                    issuer,
                });
            }
            setIsLoading(false);
        };

        loadTokenInfo();
    }, [tokenContract]);

    return { tokenInfo, isLoading };
};
