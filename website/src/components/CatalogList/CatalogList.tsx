import React, {useEffect, useState} from "react";
import DataService from "../../helpers/DataService";
import CatalogHelper from "../../helpers/CatalogHelper";
import {Link} from 'react-router-dom';
import {Avatar, Box, Card, Typography} from "@mui/material";
import GridItem from '../../components/Grid/GridItem';
import CardBody from "../Card/CardBody";
import {SiteData} from "../../types";

interface CatalogListProps {
    data: SiteData;
    id: string;
    max_size?: number;
}

const CatalogList: React.FC<CatalogListProps> = ({data, id, max_size = 100}) => {
    const [loaded, setLoaded] = useState<boolean>(false);
    const [catalog, setCatalog] = useState<CatalogHelper | null>(null);

    const defaultImage = '/assets/img/statue1.jpg';

    useEffect(() => {
        const ds = new DataService();
        console.log(data);
        ds.fetchCatalog(data.library.catalogData[id].src).then((result) => {
            console.log(result);
            const catalogHelper = new CatalogHelper(result);
            setCatalog(catalogHelper);
            setLoaded(true);
        });
    }, [data, id]);

    const generateCard = (
        image: string | undefined,
        title: string,
        content: React.ReactNode[],
        posted: string,
        src: string,
        post_id: string
    ) => (
        <GridItem xs={12} sm={12} md={12} key={src}>
            <Card sx={{padding: 2, marginBottom: 2}}>
                <Box display="flex" alignItems="center" gap={2} p={2}>
                    <Avatar
                        src={image || defaultImage}
                        alt={title}
                        sx={{width: 64, height: 64, mr: 1}}
                        variant="rounded"
                    />
                    <Box>
                        <Typography variant="h5" component={Link} to={`/post/${id}/${post_id}`}
                                    sx={{textDecoration: 'none', color: 'inherit'}}>
                            {title}
                        </Typography>
                        <Typography variant="subtitle1" color="text.secondary">
                            {posted}
                        </Typography>
                    </Box>
                </Box>
                <CardBody>
                    {content}
                </CardBody>
            </Card>
        </GridItem>
    );

    let items: React.ReactNode[] = [];
    if (catalog) {
        const iter = catalog.iteratorByNewest();

        for (let val of iter) {
            items.push(
                generateCard(
                    val.media?.src,
                    val.title,
                    val.getContentAsComponents({}),
                    val.postFormattedDate,
                    val.src,
                    val.id
                )
            );

            if (items.length >= max_size) {
                break;
            }
        }
    }

    if (loaded) return <>{items}</>;
    else return <div>Loading...</div>;
}

export default CatalogList;