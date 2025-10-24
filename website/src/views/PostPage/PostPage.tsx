import React, {useEffect, useState} from 'react';
import {useParams} from 'react-router-dom';
import Parallax from '../../components/Parallax/Parallax';
import Post from './Post';
import DataService from '../../helpers/DataService';
import CatalogHelper from '../../helpers/CatalogHelper';
import {SiteData} from '../../types';

interface PostPageProps {
    data: SiteData;
}

const PostPage: React.FC<PostPageProps> = ({data}) => {
    const {id, catalogid} = useParams();
    const [catalogImage, setCatalogImage] = useState<string | null>(null);
    const [catalogTitle, setCatalogTitle] = useState<string | null>(null);
    const [postSrc, setPostSrc] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        if (!id || !catalogid || !data.library.catalogData[catalogid]) {
            return;
        }

        const ds = new DataService();

        // Fetch catalog data for CatalogHelper
        ds.fetchCatalog(data.library.catalogData[catalogid].src).then((catalogData) => {
            const helper = new CatalogHelper(catalogData);
            setCatalogImage(helper.getCatalogImage());
            setCatalogTitle(helper.getCatalogTitle());

            if (catalogData.catalog[id]) {
                setPostSrc(catalogData.catalog[id].src);
            }

            setLoading(false);
        });
    }, [data, catalogid, id]);

    if (loading || !catalogid || !id) {
        return <div>Loading...</div>
    }

    return (
        <div>
            <Parallax image={catalogImage || ''}>
                <div style={{color: '#fff', display: 'flex', justifyContent: 'center', alignItems: 'center', height: 100}}>
                    {catalogTitle}
                </div>
            </Parallax>
            <div style={{marginTop: 32, marginBottom: 32}}>
                <Post id={postSrc!}/>
            </div>
        </div>
    );
};

export default PostPage;