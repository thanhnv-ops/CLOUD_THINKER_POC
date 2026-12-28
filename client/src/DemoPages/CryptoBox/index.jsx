import React, { Component, Fragment } from "react";
import Tabs from "react-responsive-tabs";

import { Container } from "reactstrap";
import Loader from "react-loaders";

import AppSidebar from "../../Layout/AppSidebar";
import AppHeader from "../../Layout/AppHeader";
import { connect } from "react-redux";

import { getBoxById } from "../../reducers/cryptoBoxTransactionSlice";
import { withRouter } from "../../utils/withRouter";
import { faSpinner } from "@fortawesome/free-solid-svg-icons";

import { library } from "@fortawesome/fontawesome-svg-core";
import { fab } from "@fortawesome/free-brands-svg-icons";
import CheckUID from "../../Layout/CheckUID";
import { colorOptions } from "../Tag/Tables";
import TransactionBoxTable from "./Tables/TransactionBoxTable";
import BillBoxTable from "./Tables/BillBoxTable";
import CryptoBoxDetail from "../../components/Cards/CryptoBoxDetail";
import LogBox from "./Tables/LogBox";

library.add(fab, faSpinner);

export const transformTags = tags => {
    return tags.map(tag => {
        const matchedColor = colorOptions.find(option => option.value === tag.color)?.color || "#000000";
        return {
            label: tag.name,
            value: tag._id,
            color: matchedColor,
        };
    });
};

let dummyData = [
    {
        name: "Giao dịch trung gian",
        content: <TransactionBoxTable />,
    },
    {
        name: "Bill thanh khoản",
        content: <BillBoxTable />,
    },
];

class CryptoBox extends Component {
    constructor(props) {
        super(props);
        this.state = {
            items: this.getSimpleTabs() || [],
            isMobile: window.innerWidth < 526,
            activeTab: "1",
            showMore: false,
            transform: true,
            showInkBar: true,
            selectedTabKey: 0,
            transformWidth: 400,
            loading: false,
        };
    }

    componentDidMount() {
        const { id } = this.props.params;
        this.props.getBoxById(id);
        window.addEventListener("resize", this.updateScreenSize);
    }

    componentWillUnmount() {
        window.removeEventListener("resize", this.updateScreenSize);
    }

    updateScreenSize = () => {
        this.setState({ isMobile: window.innerWidth < 526 });
    };

    componentDidUpdate(prevProps, prevState) {
        if (prevProps.box !== this.props.box && this.props.box._id) {
            this.setState({
                buyerScam: false,
                sellerScam: false,
                buyerScamMsg: [],
                sellerScamMsg: [],
            });
        }
    }

    getSimpleTabs = () => {
        const tabs = [...dummyData];

        if (this.props.user?.is_admin === 1) {
            tabs.push({
                name: "Log giao dịch",
                content: <LogBox />,
            });
        }

        return tabs.map(({ name, content }, index) => ({
            key: index,
            title: name,
            getContent: () => content,
        }));
    };

    render() {
        return (
            <Fragment>
                <AppHeader />
                <CheckUID />
                <div className="app-main">
                    <AppSidebar />
                    <div className="app-main__outer">
                        <div className="app-main__inner" style={this.state.isMobile ? { padding: 0 } : {}}>
                            {this.state.loading ? (
                                <div className="loader-wrapper d-flex justify-content-center align-items-center w-100 mt-5">
                                    <Loader type="ball-spin-fade-loader" />
                                </div>
                            ) : (
                                <>
                                    <CryptoBoxDetail isMobile={this.state.isMobile} />
                                    {this.props.loading ? (
                                        <div className="loader-wrapper d-flex justify-content-center align-items-center w-100 mt-5">
                                            <Loader type="ball-spin-fade-loader" />
                                        </div>
                                    ) : (
                                        <>
                                            <Container fluid>
                                                <div className="mb-3">
                                                    <Tabs tabsWrapperClass="card-header" {...this.state} />
                                                </div>
                                            </Container>
                                        </>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </Fragment>
        );
    }
}

const mapStateToProps = state => ({
    box: state.cryptoBox.box || {
        _id: "",
        name: "",
        messengerId: "",
        createdAt: "",
        amount: 0,
        notes: [],
        buyerCustomer: null,
        sellerCustomer: null,
        transactions: [],
        bills: [],
    },
    loading: state.cryptoBox.loading || false,
    user: state.user.user,
});

const mapDispatchToProps = {
    getBoxById,
};

export default connect(mapStateToProps, mapDispatchToProps)(withRouter(CryptoBox));
