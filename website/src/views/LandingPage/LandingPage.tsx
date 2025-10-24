import React, {useEffect, useState} from 'react';
import {Box, CircularProgress, Grid, Typography} from '@mui/material';
import GridContainer from '../../components/Grid/GridContainer';
import GridItem from '../../components/Grid/GridItem';
import DataService from '../../helpers/DataService';
import CatalogHelper from '../../helpers/CatalogHelper';
import Parallax from '../../components/Parallax/Parallax';
import CatalogList from "../../components/CatalogList/CatalogList";
import {SiteData} from '../../types';

interface LandingPageProps {
    data: SiteData;
}

const LandingPage: React.FC<LandingPageProps> = ({data}) => {
    const [loaded, setLoaded] = useState<boolean>(false);
    const [catalog, setCatalog] = useState<CatalogHelper | null>(null);
    const [views, setViews] = useState<React.ReactNode[]>([]);

    useEffect(() => {
        const ds = new DataService();
        let home_id: string | null = null;
        setViews([]);
        let out: React.ReactNode[] = [];

        for (const catalogId in data.library.catalogData) {
            if (data.library.catalogData[catalogId].type === "home") {
                home_id = catalogId;
            }
            out.push(
                <Grid container justifyContent="center" key={catalogId}>
                    <Grid container size={{xs: 12, sm: 12, md: 8}}>
                        <Typography
                            variant="h5"
                            sx={{
                                marginBottom: 3,
                                fontWeight: 700,
                                letterSpacing: 1,
                                color: 'primary.main',
                                paddingBottom: 1,
                                textTransform: 'uppercase',
                                background: 'linear-gradient(90deg, #757575, #e0e0e0)',
                                WebkitBackgroundClip: 'text',
                                WebkitTextFillColor: 'transparent',
                                textShadow: '1px 1px 2px rgba(0, 0, 0, 0.3)',
                                transition: 'transform 0.3s ease',
                                '&:hover': {
                                    transform: 'scale(1.05)',
                                },
                            }}
                        >
                            {data.library.catalogData[catalogId].title} Latest Posts
                        </Typography>
                        <CatalogList data={data} id={catalogId} max_size={2}/>
                    </Grid>
                </Grid>
            );
        }

        setViews(out);

        if (home_id) {
            ds.fetchCatalog(data.library.catalogData[home_id].src).then((result) => {
                const catalogHelper = new CatalogHelper(result);
                setCatalog(catalogHelper);
                setLoaded(true);
            });
        }
    }, [data]);

    if (!loaded || !catalog) {
        return (
            <div style={{display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh'}}>
                <span>Loading...</span>
            </div>
        );
    }

    return (
        <div>
            <Parallax image={catalog.getCatalogImage()}>
                <div style={{display: 'flex', justifyContent: 'center', alignItems: 'center', height: 200}}>
                    <GridContainer>
                        <GridItem sm={8} md={8} lg={8} sx={{textAlign: "center"}}>
                            <Typography
                                sx={{color: '#fff', fontWeight: 700, fontSize: 24, textShadow: '0 2px 8px #000'}}>
                                {data.site.title}
                            </Typography>
                        </GridItem>
                    </GridContainer>
                </div>
            </Parallax>
            <Box sx={{p: 3}}>
                {!loaded ? (
                    <Box display="flex" justifyContent="center" alignItems="center" minHeight={200}>
                        <CircularProgress/>
                    </Box>
                ) : (
                    views
                )}
            </Box>
        </div>
    );
};

export default LandingPage;