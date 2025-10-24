// Migrated from BuildCloudWebSite/website/src/components/Grid/GridContainer.jsx
import React from 'react';
import {Box, BoxProps} from '@mui/material';

interface GridContainerProps extends BoxProps {
    children?: React.ReactNode;
}

const GridContainer: React.FC<GridContainerProps> = ({children, ...rest}) => (
    <Box display="flex" flexWrap="wrap" {...rest}>
        {children}
    </Box>
);

export default GridContainer;