// Migrated and refactored for MUI 7.2.0 and React 18
import React, {useEffect, useRef, useState} from 'react';
import Box, {BoxProps} from '@mui/material/Box';

interface ParallaxProps extends Omit<BoxProps, 'filter'> {
    image: string;
    filter?: boolean;
    small?: boolean;
    children?: React.ReactNode;
    style?: React.CSSProperties;
}

const Parallax: React.FC<ParallaxProps> = ({
                                               image,
                                               filter = false,
                                               small = false,
                                               children,
                                               style = {},
                                               ...rest
                                           }) => {
    const [transform, setTransform] = useState<string>('translate3d(0,0px,0)');
    const parallaxRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleScroll = () => {
            const windowScrollTop = window.pageYOffset / 3;
            setTransform(`translate3d(0,${windowScrollTop}px,0)`);
        };
        window.addEventListener('scroll', handleScroll);
        handleScroll();
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <Box
            ref={parallaxRef}
            sx={{
                width: '100vw',
                left: '50%',
                right: '50%',
                marginLeft: '-50vw',
                marginRight: '-50vw',
                position: 'relative',
                minHeight: small ? 100 : 200,
                backgroundImage: `url(${image})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                filter: filter ? 'brightness(0.7)' : undefined,
                transform,
                transition: 'transform 0.2s',
                ...style,
            }}
            {...rest}
        >
            <Box
                sx={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.35) 100%)',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    zIndex: 1,
                }}
            />
            <Box sx={{position: 'relative', zIndex: 2, width: '100%'}}>{children}</Box>
        </Box>
    );
};

export default Parallax;