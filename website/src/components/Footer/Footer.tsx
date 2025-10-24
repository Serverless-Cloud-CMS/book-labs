// Migrated and refactored for MUI 7.2.0 and React 18
import React, {useState} from 'react';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

interface FooterLink {
    href: string;
    text: string;
    target?: string;
}

interface FooterConfig {
    text: string;
    links: FooterLink[];
}

interface FooterProps {
    data: {
        footer?: FooterConfig;
    };
}

const Footer: React.FC<FooterProps> = ({data}) => {
    const [footerConfig] = useState<FooterConfig>(data.footer || {text: '', links: []});

    return (
        <Box component="footer" sx={{py: 2, px: 1, mt: 'auto', backgroundColor: 'background.paper'}}>
            <Box sx={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap'}}>
                <List sx={{display: 'flex', p: 0}}>
                    {footerConfig.links.map((link, idx) => (
                        <ListItem key={idx} sx={{width: 'auto', p: 0, pr: 2}}>
                            <a href={link.href} target={link.target || '_self'}
                               rel={link.target === '_blank' ? 'noopener noreferrer' : undefined}>
                                {link.text}
                            </a>
                        </ListItem>
                    ))}
                </List>
                <Typography variant="body2" color="text.secondary" align="right">
                    {footerConfig.text}
                </Typography>
            </Box>
        </Box>
    );
};

export default Footer;