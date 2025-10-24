import React, {useEffect, useState} from 'react';
import {Avatar, Box, CircularProgress, Typography} from '@mui/material';
import GridContainer from '../../components/Grid/GridContainer';
import GridItem from '../../components/Grid/GridItem';
import DataService from '../../helpers/DataService';
import Blog from '../../helpers/ContentHelper';

interface PostProps {
    id?: string;
}

const defaultImage = '/assets/img/statue1.jpg';

const Post: React.FC<PostProps> = ({id}) => {
    const [data, setData] = useState<Blog | null>(null);
    const [loaded, setLoaded] = useState<boolean>(false);
    const [title, setTitle] = useState<string>('Post');

    useEffect(() => {
        if (!id) return;
        const ds = new DataService();
        ds.fetchContent(id).then((result) => {
            const content = new Blog(result, {});
            setData(content);
            setTitle(content.title);
            setLoaded(true);
        });
    }, [id]);

    if (!loaded || !data) {
        return <Box display="flex" justifyContent="center" alignItems="center"
                    minHeight={200}><CircularProgress/></Box>;
    }

    const image = data.hasMedia()
        ? Blog.cleanURL(import.meta.env.VITE_CONTENT_URL as string, data.media[0]?.src || defaultImage)
        : defaultImage;
    const formattedDate = data.formattedDate;
    const content = data.getContentAsComponents();

    return (
        <Box sx={{p: 4}}>
            <GridContainer>
                <GridItem xs={12} sm={12} md={12}>
                    <Box display="flex" alignItems="center" gap={2} mb={2}>
                        <Avatar src={image} alt={title} sx={{width: 96, height: 96}} variant="rounded"/>
                        <Box>
                            <Typography variant="h4">{title}</Typography>
                            <Typography variant="subtitle2" color="text.secondary">{formattedDate}</Typography>
                            <Typography variant="subtitle2" color="text.secondary">{data.author}</Typography>
                            <Typography variant="subtitle2">Read Time: {data.time_read}</Typography>
                        </Box>
                    </Box>
                </GridItem>
            </GridContainer>
            {content}
        </Box>
    );
};

export default Post;