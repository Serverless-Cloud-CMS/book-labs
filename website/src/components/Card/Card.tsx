import React from 'react';
import {Box, BoxProps} from '@mui/material';

interface CardProps extends Omit<BoxProps, 'border' | 'borderColor'> {
    children?: React.ReactNode;
    plain?: boolean;
    carousel?: boolean;
}

const Card: React.FC<CardProps> = ({
                                       children,
                                       plain = false,
                                       carousel = false,
                                       sx = {},
                                       ...rest
                                   }) => {
    return (
        <Box
            sx={{
                borderRadius: 2,
                boxShadow: plain ? 'none' : 3,
                background: '#fff',
                p: plain ? 0 : 2,
                mb: 2,
                ...(carousel && {overflow: 'hidden'}),
                ...sx,
            }}
            {...rest}
        >
            {children}
        </Box>
    );
};

export default Card;