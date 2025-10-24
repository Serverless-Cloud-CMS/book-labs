import React, {useEffect, useState} from 'react';
import {Box, CircularProgress, Typography} from '@mui/material';
import GridContainer from '../../components/Grid/GridContainer';
import GridItem from '../../components/Grid/GridItem';
import DataService from '../../helpers/DataService';
import CatalogHelper from '../../helpers/CatalogHelper';
import {useParams} from 'react-router-dom';
import Parallax from '../../components/Parallax/Parallax';
import CatalogList from "../../components/CatalogList/CatalogList";
import {SiteData} from '../../types';

interface CatalogPageProps {
    data: SiteData;
}


const CatalogPage: React.FC<CatalogPageProps> = ({data}) => {
    const [catalog, setCatalog] = useState<CatalogHelper | null>(null);
    const [loaded, setLoaded] = useState<boolean>(false);
    const [title, setTitle] = useState<string>('Catalog');
    const [description, setDescription] = useState<string>('Catalog');

    const {id} = useParams();

    useEffect(() => {
        if (!id || !data.library.catalogData[id]) {
            return;
        }

        const ds = new DataService();
        ds.fetchCatalog(data.library.catalogData[id].src).then((result) => {
            const catalogHelper = new CatalogHelper(result);
            setCatalog(catalogHelper);
            setTitle(result.header?.title || 'Catalog');
            setDescription(result.header?.description || 'Catalog');
            setLoaded(true);
        });
    }, [data, id]);

    if (!loaded || !catalog || !id) {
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
                        <GridItem sm={8} md={8} lg={6} sx={{textAlign: "center"}}>
                            <Typography
                                sx={{color: '#fff', fontWeight: 700, fontSize: 24, textShadow: '0 2px 8px #000'}}>
                                {title}
                            </Typography>
                            <Typography
                                sx={{color: '#fff', fontWeight: 700, fontSize: 12, textShadow: '0 2px 8px #000'}}>
                                {description}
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
                    <CatalogList data={data} id={id} max_size={100}/>
                )}
            </Box>
        </div>
    );
};

export default CatalogPage;