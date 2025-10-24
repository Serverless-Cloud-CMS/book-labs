import React from 'react';
import {Box, BoxProps} from '@mui/material';

interface CardBodyProps extends BoxProps {
    children?: React.ReactNode;
}

const CardBody: React.FC<CardBodyProps> = ({children, sx = {}, ...rest}) => (
    <Box sx={{p: 2, ...sx}} {...rest}>
        {children}
    </Box>
);

export default CardBody;