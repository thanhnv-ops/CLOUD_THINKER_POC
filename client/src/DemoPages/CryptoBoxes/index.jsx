import React, { Component, Fragment } from "react";
import Tabs from "react-responsive-tabs";

import { Button, Card, CardBody, Col, Container, Input, Label } from "reactstrap";
import Select from "react-select";

import AppSidebar from "../../Layout/AppSidebar";
import AppHeader from "../../Layout/AppHeader";
import BoxTable from "./Tables";
import { connect } from "react-redux";
import { fetchTags } from "../../services/tagService";
import { findColorByValue } from "../Tag/Tables";
import Row from "../Components/GuidedTours/Examples/Row";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSearch } from "@fortawesome/free-solid-svg-icons";
import CheckUID from "../../Layout/CheckUID";
import { getBoxTransactions, getBoxTransactionsNoLoad, setFilters } from "../../reducers/cryptoBoxTransactionSlice";
import { DatePicker, Multiselect } from "react-widgets/cjs";

const DropdownIndicator = () => null;
const ClearIndicator = () => null;
const IndicatorSeparator = () => null;

export const dummyData = [
    {
        name: "Danh sách box",
        content: <BoxTable />,
    },
];

const statusList = [
    { value: "active", name: "Đang hoạt động" },
    { value: "lock", name: "Bị khóa" },
    { value: "complete", name: "Hoàn thành" },
    { value: "draft", name: "Nháp" },
];

const customStyles = {
    multiValue: (styles, { data }) => ({
        ...styles,
        backgroundColor: data.color,
        color: "white",
        borderRadius: "5px",
    }),
    multiValueLabel: styles => ({
        ...styles,
        color: "white",
    }),
    option: (styles, { data }) => ({
        ...styles,
        color: data.color,
        cursor: "pointer",
    }),
};

class Boxes extends Component {
    constructor(props) {
        super(props);

        this.toggle = this.toggle.bind(this);
        this.state = {
            activeTab: "1",
            showMore: true,
            transform: true,
            showInkBar: true,
            items: this.getSimpleTabs() || [],
            selectedTabKey: 0,
            transformWidth: 400,
            isMobile: window.innerWidth < 768,
            tags: [],
        };
    }

    componentWillUnmount() {
        window.removeEventListener("resize", this.updateScreenSize);
    }

    componentDidMount() {
        this.getTags();
    }

    updateScreenSize = () => {
        this.setState({ isMobile: window.innerWidth < 768 });
    };

    toggle(tab) {
        if (this.state.activeTab !== tab) {
            this.setState({
                activeTab: tab,
            });
        }
    }

    getTags = async () => {
        const res = await fetchTags();
        this.setState({
            tags: res.tags.map(item => ({
                label: item.name,
                value: item._id,
                color: findColorByValue(item.color),
            })),
        });
    };

    getSimpleTabs = () =>
        dummyData.map(({ name, content }, index) => ({
            key: index,
            title: name,
            getContent: () => content,
        }));

    render() {
        let filters = this.props.filters || {
            tags: [],
            messengerId: "",
            status: [],
            minAmount: "",
            maxAmount: "",
            startDate: "",
            endDate: "",
            page: 1,
            limit: 10,
        };

        return (
            <Fragment>
                <AppHeader />
                <CheckUID />
                <div className="app-main">
                    <AppSidebar />
                    <div className="app-main__outer">
                        <div className="app-main__inner" style={this.state.isMobile ? { padding: 0 } : {}}>
                            <Container fluid>
                                <Card className="main-card mb-3">
                                    <CardBody
                                        onKeyDown={e => {
                                            if (e.key === "Enter") {
                                                this.props.setFilters({ ...this.props.filters, page: 1 });
                                                this.props.getBoxTransactions(this.props.filters);
                                            }
                                        }}>
                                        <Row>
                                            <Col md={3} sm={6} xs={12} className="pe-2 mb-2" style={{ zIndex: 4 }}>
                                                <Label>Tags</Label>
                                                <Select
                                                    isMulti
                                                    options={this.state.tags}
                                                    styles={customStyles}
                                                    value={filters.tags}
                                                    onChange={value => {
                                                        this.props.setFilters({
                                                            ...filters,
                                                            tags: value,
                                                            messengerId: "",
                                                        });
                                                    }}
                                                    placeholder="Tags ..."
                                                    components={{ DropdownIndicator, ClearIndicator, IndicatorSeparator }}
                                                />
                                            </Col>
                                            <Col md={3} sm={6} xs={12} className="pe-2 mb-2">
                                                <Label>Trạng thái</Label>
                                                <Multiselect
                                                    data={statusList}
                                                    value={statusList.filter(s => filters?.status?.includes(s.value))}
                                                    onChange={selected =>
                                                        this.props.setFilters({
                                                            ...filters,
                                                            messengerId: "",
                                                            status: selected.map(s => s.value),
                                                        })
                                                    }
                                                    textField="name"
                                                    valueField="value"
                                                    placeholder="Chọn trạng thái"
                                                />
                                            </Col>
                                            <Col md={3} sm={6} xs={12} className="pe-2 mb-2">
                                                <Label>Số tiền min</Label>
                                                <Input
                                                    type="text"
                                                    value={filters?.minAmount || 0}
                                                    onChange={e => {
                                                        const rawValue = e.target.value.replace(/,/g, "");

                                                        if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
                                                            const numericValue = parseFloat(rawValue) || 0;
                                                            const newValue = rawValue.endsWith(".") ? rawValue : numericValue < 0 ? 0 : numericValue;
                                                            this.props.setFilters({
                                                                ...filters,
                                                                minAmount: newValue,
                                                            });
                                                        }
                                                    }}
                                                    className="form-control"
                                                />
                                            </Col>

                                            <Col md={3} sm={6} xs={12} className="pe-2 mb-2">
                                                <Label>Số tiền max</Label>
                                                <Input
                                                    type="text"
                                                    value={filters?.maxAmount || 0}
                                                    onChange={e => {
                                                        const rawValue = e.target.value.replace(/,/g, "");

                                                        if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
                                                            const numericValue = parseFloat(rawValue) || 0;
                                                            const newValue = rawValue.endsWith(".") ? rawValue : numericValue < 0 ? 0 : numericValue;
                                                            this.props.setFilters({
                                                                ...filters,
                                                                maxAmount: newValue,
                                                            });
                                                        }
                                                    }}
                                                    className="form-control"
                                                />
                                            </Col>
                                            <Col md={3} sm={6} xs={12} className="pe-2 mb-2">
                                                <Label>Start Date</Label>
                                                <DatePicker
                                                    selected={filters?.startDate ? new Date(filters.startDate) : null}
                                                    selectsStart
                                                    startDate={filters?.startDate ? new Date(filters.startDate) : null}
                                                    endDate={filters?.endDate ? new Date(filters.endDate) : null}
                                                    onChange={date => {
                                                        date.setHours(0, 0, 0, 0);
                                                        this.props.setFilters({
                                                            ...filters,
                                                            messengerId: "",
                                                            startDate: date ? date.toISOString() : "",
                                                        });
                                                    }}
                                                    dateFormat="yyyy-MM-dd"
                                                />
                                            </Col>
                                            <Col md={3} sm={6} xs={12} className="pe-2 mb-2">
                                                <Label>End Date</Label>
                                                <DatePicker
                                                    selected={filters?.endDate ? new Date(filters.endDate) : null}
                                                    selectsEnd
                                                    startDate={filters?.startDate ? new Date(filters.startDate) : null}
                                                    endDate={filters?.endDate ? new Date(filters.endDate) : null}
                                                    onChange={date => {
                                                        date.setHours(23, 59, 59, 999);
                                                        this.props.setFilters({
                                                            ...filters,
                                                            messengerId: "",
                                                            endDate: date ? date.toISOString() : "",
                                                        });
                                                    }}
                                                    dateFormat="yyyy-MM-dd"
                                                />
                                            </Col>
                                            <div className="btn-actions-pane-right">
                                                <div>
                                                    <Label>&nbsp;</Label>
                                                </div>
                                                <Button
                                                    className="btn-wide me-2 mt-2 btn-dashed"
                                                    color="primary"
                                                    onClick={() => {
                                                        this.props.setFilters({ ...filters, page: 1 });
                                                        this.props.getBoxTransactions({ ...filters, page: 1 });
                                                    }}>
                                                    <FontAwesomeIcon icon={faSearch} className="me-2" />
                                                    Tìm kiếm
                                                </Button>
                                            </div>
                                        </Row>
                                        <Row></Row>
                                    </CardBody>
                                </Card>
                            </Container>
                            <Container fluid>
                                <div className="mb-3">
                                    <Tabs tabsWrapperClass="card-header" {...this.state} />
                                </div>
                            </Container>
                        </div>
                    </div>
                </div>
            </Fragment>
        );
    }
}

const mapStateToProps = state => ({
    filters: state.cryptoBox.filter,
});

const mapDispatchToProps = {
    setFilters,
    getBoxTransactions,
    getBoxTransactionsNoLoad,
};

export default connect(mapStateToProps, mapDispatchToProps)(Boxes);
