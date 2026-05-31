import {HashRouter, NavLink, Route, Routes} from 'react-router-dom';
import LandingPage from './views/LandingPage/LandingPage';
import CatalogPage from './views/CatalogPage/CatalogPage';
import PostPage from './views/PostPage/PostPage';

import './App.css';
import React, {useEffect, useState} from "react";
import DataService from "./helpers/DataService";
import Header from "./components/Header/Header";
import HeaderLinks from "./components/Header/HeaderLinks";
import Footer from "./components/Footer/Footer";
import {SiteData} from "./types";

function App() {
    const [links, setLinks] = useState<React.ReactElement[]>([]);
    const [data, setData] = useState<SiteData>({
        site: {title: "", version: ""},
        library: {catalogData: {}},
        footer: {
            text: "",
            links: []
        }
    });
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        const ds = new DataService();
        ds.fetchHeaderLinks().then((result) => {
            result = result as SiteData;
            const links = Object.entries(result.library.catalogData).map(([id, v], index) => {

                const link = `catalog/${id}`;
                return (
                    <NavLink
                        key={`nav-${index}`}
                        to={link}
                        className={({isActive}) =>
                            "nav-link" + (!isActive ? " unselected" : "")
                        }
                    >
                        {v.title.toUpperCase()}
                    </NavLink>
                );
            });

            setData(result);
            setLinks(links);
            setLoading(false);
        });
    }, []);

    if (loading) {
        return (
            <div style={{display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh'}}>
                <span>Loading...</span>
            </div>
        );
    }

    return (
        <HashRouter>
            <Header
                brand={data.site.title}
                rightLinks={<HeaderLinks links={links}/>}
                fixed
                changeColorOnScroll={{height: 200, color: "white"}}
            />
            <Routes>
                <Route path="/" element={<LandingPage data={data}/>}/>
                <Route path="catalog/:id" element={<CatalogPage data={data}/>}/>
                <Route path="post/:catalogid/:id" element={<PostPage data={data}/>}/>
            </Routes>
            <Footer data={data}/>
        </HashRouter>
    );
}

export default App;