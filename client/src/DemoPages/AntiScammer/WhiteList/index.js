import React, { useState, useEffect, Fragment } from "react";
import Tabs from "react-responsive-tabs";
import { Container } from "reactstrap";

import CustomerTable from "./Tables";

export const dummyData = [
    {
        name: "Danh sách white list",
        content: <CustomerTable />,
    },
];

const Customer = () => {
    const [activeTab] = useState("1");
    const [showMore] = useState(true);
    const [transform] = useState(true);
    const [showInkBar] = useState(true);
    const [items, setItems] = useState([]);
    const [selectedTabKey] = useState(0);
    const [transformWidth] = useState(400);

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
        </Fragment>
    );
};

export default Customer;
