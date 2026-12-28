import React, { useState, useEffect, Fragment } from "react";
import Tabs from "react-responsive-tabs";
import { Container } from "reactstrap";

import MessengerInfoTable from "./Tables";
import AppHeader from "../../Layout/AppHeader";
import AppSidebar from "../../Layout/AppSidebar";

export const dummyData = [
    {
        name: "Danh sách mhóm chat",
        content: <MessengerInfoTable />,
    },
];

const MessengerInfo = () => {
    const [activeTab] = useState("1");
    const [showMore] = useState(true);
    const [transform] = useState(true);
    const [showInkBar] = useState(true);
    const [items, setItems] = useState([]);
    const [selectedTabKey] = useState(0);
    const [transformWidth] = useState(400);

    const isMobile = window.innerWidth < 600;

    useEffect(() => {
        setItems(getSimpleTabs());
    }, []);

    const getSimpleTabs = () =>
        dummyData.map(({ name, content }, index) => ({
            key: index,
            title: name,
            getContent: () => content,
        }));

    return (
        <Fragment>
            <AppHeader />
            <div className="app-main">
                <AppSidebar />
                <div className="app-main__outer">
                    <div className="app-main__inner" style={isMobile ? { padding: 0 } : {}}>
                        <Container fluid>
                            <div className="mb-3">
                                <Tabs
                                    tabsWrapperClass="card-header"
                                    activeTab={activeTab}
                                    showMore={showMore}
                                    transform={transform}
                                    showInkBar={showInkBar}
                                    items={items}
                                    selectedTabKey={selectedTabKey}
                                    transformWidth={transformWidth}
                                />
                            </div>
                        </Container>
                    </div>
                </div>
            </div>
        </Fragment>
    );
};

export default MessengerInfo;
