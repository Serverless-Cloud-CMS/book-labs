// Migrated and refactored for MUI 7.2.0 and React 18
import React from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import {SvgIconComponent} from '@mui/icons-material';

type ColorType = 'primary' | 'warning' | 'danger' | 'success' | 'info' | 'rose' | 'gray';

const colorMap: Record<ColorType, string> = {
    primary: 'primary.main',
    warning: 'warning.main',
    danger: 'error.main',
    success: 'success.main',
    info: 'info.main',
    rose: 'secondary.main',
    gray: 'grey.500',
};

interface InfoAreaProps {
    icon: SvgIconComponent;
    title: React.ReactNode;
    description: React.ReactNode;
    iconColor?: ColorType;
    vertical?: boolean;
}

const InfoArea: React.FC<InfoAreaProps> = ({
                                               icon: Icon,
                                               title,
                                               description,
                                               iconColor = 'gray',
                                               vertical = false
                                           }) => (
    <Box
        sx={{
            display: 'flex',
            flexDirection: vertical ? 'column' : 'row',
            alignItems: 'center',
            mb: 2,
        }}
    >
        <Box
            sx={{
                bgcolor: colorMap[iconColor] || colorMap.gray,
                borderRadius: '50%',
                width: 56,
                height: 56,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mr: vertical ? 0 : 2,
                mb: vertical ? 2 : 0,
            }}
        >
            {Icon && <Icon sx={{color: '#fff', fontSize: 32}}/>}
        </Box>
        <Box>
            <Typography variant="h6" sx={{mb: 1}}>{title}</Typography>
            <Typography variant="body2" color="text.secondary">{description}</Typography>
        </Box>
    </Box>
);

export default InfoArea;