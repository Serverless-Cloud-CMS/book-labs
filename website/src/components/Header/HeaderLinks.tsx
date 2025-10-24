// Migrated and refactored for MUI 7.2.0 and React 18
import React from 'react';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Box from '@mui/material/Box';
import useMediaQuery from '@mui/material/useMediaQuery';
import {useTheme} from '@mui/material/styles';

interface HeaderLinksProps {
    links?: React.ReactElement[];
    orientation?: 'horizontal' | 'vertical';
}

const HeaderLinks: React.FC<HeaderLinksProps> = ({
                                                     links = [],
                                                     orientation = 'horizontal'
                                                 }) => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const isDrawer = orientation === 'vertical';

    // Determine if we should use vertical layout
    // Either explicitly set via props or on mobile devices
    const useVerticalLayout = isDrawer || (isMobile && !isDrawer);

    return (
        <List
            sx={{
                display: 'flex',
                flexDirection: useVerticalLayout ? 'column' : 'row',
                flexWrap: useVerticalLayout ? 'nowrap' : 'wrap',
                alignItems: useVerticalLayout ? 'flex-start' : 'center',
                justifyContent: useVerticalLayout ? 'flex-start' : 'flex-end',
                gap: {xs: 1, sm: 1.5, md: 2},
                p: 0,
                width: '100%'
            }}
        >
            {links.map((link, idx) => (
                <ListItem
                    sx={{
                        p: useVerticalLayout ? 1 : 0,
                        width: useVerticalLayout ? '100%' : 'auto',
                        minWidth: useVerticalLayout ? 'unset' : {xs: '80px', sm: 'auto'},
                        justifyContent: useVerticalLayout ? 'flex-start' : 'center',
                        borderRadius: '4px',
                        '&:hover': {
                            backgroundColor: useVerticalLayout ? 'rgba(25, 118, 210, 0.04)' : 'transparent',
                        }
                    }}
                    key={link.key || idx}
                >
                    {/* Render the link as-is, assuming it's a React element with props */}
                    <Box sx={{width: useVerticalLayout ? '100%' : 'auto'}}>
                        {React.cloneElement(link, {key: link.key || idx})}
                    </Box>
                </ListItem>
            ))}
        </List>
    );
};

export default HeaderLinks;