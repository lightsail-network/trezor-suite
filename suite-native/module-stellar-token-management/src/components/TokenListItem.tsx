import { Pressable } from 'react-native';

import { Box, Text } from '@suite-native/atoms';
import { CryptoIcon } from '@suite-native/icons';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles';

type TokenListItemProps = {
    assetCode: string;
    issuer: string;
    name?: string;
    onPress: () => void;
};

const containerStyle = prepareNativeStyle(utils => ({
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: utils.spacings.sp12,
    paddingHorizontal: utils.spacings.sp16,
}));

const iconContainerStyle = prepareNativeStyle(utils => ({
    width: utils.spacings.sp40,
    height: utils.spacings.sp40,
    borderRadius: utils.borders.radii.r20,
    backgroundColor: utils.colors.backgroundSurfaceElevation2,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: utils.spacings.sp12,
}));

export const TokenListItem = ({ assetCode, issuer, name, onPress }: TokenListItemProps) => {
    const { applyStyle } = useNativeStyles();
    const contractAddress = `${assetCode}-${issuer}`;

    return (
        <Pressable onPress={onPress}>
            <Box style={applyStyle(containerStyle)}>
                <Box style={applyStyle(iconContainerStyle)}>
                    <CryptoIcon symbol="xlm" contractAddress={contractAddress} size="small" />
                </Box>
                <Box flex={1}>
                    <Text variant="body">{name || assetCode}</Text>
                    <Text variant="hint" color="textSubdued">
                        {assetCode}
                    </Text>
                </Box>
            </Box>
        </Pressable>
    );
};
