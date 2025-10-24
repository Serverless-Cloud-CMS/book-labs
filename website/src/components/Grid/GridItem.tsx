// Migrated from BuildCloudWebSite/website/src/components/Grid/GridItem.jsx
import React from 'react';
import {Box, BoxProps} from '@mui/material';

interface GridItemProps extends BoxProps {
    children?: React.ReactNode;
    xs?: number;
    sm?: number;
    md?: number;
    lg?: number;
    xl?: number;
}

const GridItem: React.FC<GridItemProps> = ({
                                               children,
                                               xs = 12,
                                               sm,
                                               md,
                                               lg,
                                               xl,
                                               ...rest
                                           }) => {
    // Responsive width using MUI's sx prop
    const getWidth = (size?: number) => (size ? `${(size / 12) * 100}%` : undefined);

    return (
        <Box
            sx={{
                flexBasis: getWidth(xs),
                maxWidth: getWidth(xs),
                ...(sm && {'@media (min-width:600px)': {flexBasis: getWidth(sm), maxWidth: getWidth(sm)}}),
                ...(md && {'@media (min-width:900px)': {flexBasis: getWidth(md), maxWidth: getWidth(md)}}),
                ...(lg && {'@media (min-width:1200px)': {flexBasis: getWidth(lg), maxWidth: getWidth(lg)}}),
                ...(xl && {'@media (min-width:1536px)': {flexBasis: getWidth(xl), maxWidth: getWidth(xl)}}),
            }}
            {...rest}
        >
            {children}
        </Box>
    );
};

export default GridItem;