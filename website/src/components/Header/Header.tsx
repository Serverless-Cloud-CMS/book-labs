// Migrated from BuildCloudWebSite/website/src/components/Header/Header.jsx
// This is a placeholder. The full migration will include MUI AppBar, Toolbar, and props for color, brand, rightLinks, etc.
import React, {useEffect, useState} from 'react';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import MenuIcon from '@mui/icons-material/Menu';
import Drawer from '@mui/material/Drawer';
import Box from '@mui/material/Box';
import {Link} from 'react-router-dom';

interface ChangeColorOnScrollProps {
    height: number;
    color: string;
}

interface HeaderProps {
    brand?: React.ReactNode;
    leftLinks?: React.ReactNode;
    rightLinks?: React.ReactNode;
    color?: string;
    fixed?: boolean;
    absolute?: boolean;
    changeColorOnScroll?: ChangeColorOnScrollProps;
}

// Accepts: brand, leftLinks, rightLinks, color, fixed, absolute, changeColorOnScroll
const Header: React.FC<HeaderProps> = ({
                                           brand = '',
                                           leftLinks = null,
                                           rightLinks = null,
                                           color = 'default',
                                           fixed = false,
                                           absolute = false,
                                           changeColorOnScroll = null,
                                       }) => {
    const [mobileOpen, setMobileOpen] = useState<boolean>(false);
    const [appBarColor, setAppBarColor] = useState<string>(color);

    // Scroll color change logic
    useEffect(() => {
        if (!changeColorOnScroll) return;
        const handleScroll = () => {
            const scrollTop = window.pageYOffset;
            if (scrollTop > changeColorOnScroll.height) {
                setAppBarColor(changeColorOnScroll.color);
            } else {
                setAppBarColor(color);
            }
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, [changeColorOnScroll, color]);

    // AppBar position
    let position: 'static' | 'fixed' | 'absolute' = 'static';
    if (fixed) position = 'fixed';
    if (absolute) position = 'absolute';

    // Mobile drawer
    const handleDrawerToggle = () => setMobileOpen(!mobileOpen);

    // @ts-ignore
    // @ts-ignore
    return (
        <AppBar
            position={position}
            color={appBarColor as any}
            elevation={2}
            sx={{
                background: '#fff',
                color: '#222',
                boxShadow: '0 2px 8px rgba(25, 118, 210, 0.06)',
                borderBottom: '1px solid #e3e8ee',
                zIndex: 1201,
                transition: 'background 0.3s',
            }}
        >
            <Toolbar sx={{minHeight: {xs: 64, md: 72}, px: {xs: 2, md: 8}}}>
                {/* Mobile menu button */}
                {(leftLinks || rightLinks) && (
                    <IconButton
                        color="inherit"
                        edge="start"
                        onClick={handleDrawerToggle}
                        sx={{display: {md: 'none', xs: 'inline-flex'}, mr: 2}}
                        aria-label="open drawer"
                    >
                        <MenuIcon/>
                    </IconButton>
                )}
                {/* Brand */}
                <Typography
                    variant="h4"
                    sx={{
                        fontWeight: 900,
                        letterSpacing: '-1.5px',
                        color: appBarColor === 'transparent' ? '#222' : '#222',
                        fontFamily: 'Inter, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif',
                        textTransform: 'uppercase',
                        fontSize: {xs: '1.5rem', sm: '1.75rem', md: '2rem'},
                        mr: {xs: 2, sm: 4, md: 6},
                    }}
                >
                    <Link to={"/"}>{brand}</Link>
                </Typography>
                {/* Desktop left links */}
                <Box sx={{flexGrow: 1, display: {xs: 'none', md: 'flex'}}}>
                    {leftLinks}
                </Box>
                {/* Right links - desktop only */}
                <Box
                    sx={{
                        flexGrow: 0,
                        display: {xs: 'none', md: 'flex'},
                        justifyContent: 'flex-end',
                        overflow: 'hidden'
                    }}
                >
                    {rightLinks}
                </Box>
            </Toolbar>
            {/* Mobile Drawer */}
            <Drawer
                anchor="left"
                open={mobileOpen}
                onClose={handleDrawerToggle}
                ModalProps={{keepMounted: true}}
                sx={{
                    display: {xs: 'block', md: 'none'},
                    '& .MuiDrawer-paper': {boxSizing: 'border-box', width: 280},
                }}
            >
                <Box
                    sx={{
                        width: 280,
                        p: 3,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 3
                    }}
                    role="presentation"
                    onClick={handleDrawerToggle}
                >
                    {/* Brand in drawer */}
                    {(
                        <Typography
                            variant="h5"
                            sx={{
                                fontWeight: 900,
                                letterSpacing: '-1px',
                                color: '#222',
                                fontFamily: 'Inter, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif',
                                textTransform: 'uppercase',
                                borderBottom: '1px solid #e3e8ee',
                                pb: 2,
                                mb: 1
                            }}
                        >
                            <Link to={"/"}>{brand}</Link>
                        </Typography>
                    )}

                    {/* Left links in drawer */}
                    {leftLinks && (
                        <Box sx={{mb: 2}}>
                            {React.isValidElement(leftLinks) && React.cloneElement(leftLinks)}
                        </Box>
                    )}

                    {/* Right links in drawer */}
                    {rightLinks && (
                        <Box sx={{mt: 'auto'}}>
                            {React.isValidElement(rightLinks) && React.cloneElement(rightLinks)}
                        </Box>
                    )}
                </Box>
            </Drawer>
        </AppBar>
    );
};

export default Header;