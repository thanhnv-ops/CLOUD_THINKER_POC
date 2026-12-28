import React, { Component, Fragment } from "react";

import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Container, Input, Label, Row } from "reactstrap";

import AppSidebar from "../../Layout/AppSidebar";
import AppHeader from "../../Layout/AppHeader";
import { connect } from "react-redux";
import { VerticalTimeline, VerticalTimelineElement } from "react-vertical-timeline-component";
import { fetchLogs } from "../../services/logService";
import { formatDate } from "../Transactions/Tables/data";
import { SERVER_URL } from "../../services/url";
import { Combobox, DatePicker, Multiselect } from "react-widgets/cjs";
import { fetchStaffs } from "../../services/staffService";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSearch } from "@fortawesome/free-solid-svg-icons";
import Loader from "react-loaders";
import PaginationTable from "../Transactions/Tables/PaginationTable";

const actions = [
    {
        label: "Tạo GDTG",
        value: "CREATE_TRANSACTION",
    },
    {
        label: "Xác nhận GDTG",
        value: "CONFIRM_TRANSACTION",
    },
    {
        label: "Hủy GDTG",
        value: "CANCEL_TRANSACTION",
    },
    {
        label: "Cập nhật GDTG",
        value: "UPDATE_TRANSACTION",
    },
    {
        label: "Tạo thanh toán",
        value: "CREATE_BILL",
    },
    {
        label: "Xác nhận thanh toán",
        value: "CONFIRM_BILL",
    },
    {
        label: "Hủy thanh toán",
        value: "CANCEL_BILL",
    },
    {
        label: "Cập nhật thanh toán",
        value: "UPDATE_BILL",
    },
    {
        label: "Đảo thanh khoản",
        value: "SWITCH_BILL",
    },
    {
        label: "Cập nhật box",
        value: "UPDATE_BOX",
    },
    {
        label: "Hoàn tác box",
        value: "UNDO_BOX",
    },
    {
        label: "Thêm note",
        value: "ADD_NOTE",
    },
    {
        label: "Xoá note",
        value: "DELETE_NOTE",
    },
    {
        label: "Khóa(mở) box",
        value: "SWITCH_LOCK",
    },
];

class Logs extends Component {
    constructor(props) {
        super(props);
        this.state = {
            logs: [],
            staffs: [],
            loading: false,
            filters: {
                userId: [],
                actions: [],
                startDate: "",
                endDate: "",
                page: 1,
                limit: 50,
                messengerId: "",
            },
            pagination: {
                totalDocs: 0,
                totalPages: 0,
                currentPage: 1,
                hasNextPage: false,
                hasPrevPage: false,
            },
        };
    }

    componentDidMount() {
        this.getLogs();
        this.getStaffs();
    }

    getLogs = async () => {
        try {
            this.setState({ loading: true });
            const res = await fetchLogs(this.state.filters);
            this.setState({ logs: res.data, pagination: res.pagination, loading: false });
        } catch (error) {
            console.error(error);
            this.setState({ loading: false });
        }
    };

    getStaffs = async () => {
        const data = await fetchStaffs();
        this.setState({
            staffs: data.data,
        });
    };

    updateScreenSize = () => {
        this.setState({ isMobile: window.innerWidth < 768 });
    };

    render() {
        let { staffs, filters, pagination } = this.state;
        return (
            <Fragment>
                <AppHeader />
                <div className="app-main">
                    <AppSidebar />
                    <div className="app-main__outer">
                        <div className="app-main__inner" style={this.state.isMobile ? { padding: 0 } : {}}>
                            <Container fluid>
                                <Row>
                                    <Card className="main-card mb-3">
                                        <CardBody
                                            onKeyDown={async e => {
                                                if (e.key === "Enter") {
                                                    await this.setState({ filters: { ...filters, page: 1, messengerId: "" } });
                                                    this.getLogs();
                                                }
                                            }}>
                                            <Row>
                                                <Col md={3} sm={6} className="pe-2 mb-2">
                                                    <Label>Nhân viên</Label>
                                                    <Multiselect
                                                        data={staffs}
                                                        value={staffs.filter(s => filters.userId.includes(s._id))}
                                                        onChange={selected =>
                                                            this.setState({
                                                                filters: {
                                                                    ...filters,
                                                                    userId: selected.map(s => s._id),
                                                                    messengerId: "",
                                                                },
                                                            })
                                                        }
                                                        textField="name_staff"
                                                        valueField="_id"
                                                        placeholder="Chọn nhân viên"
                                                    />
                                                </Col>

                                                <Col md={3} sm={6} className="pe-2 mb-2">
                                                    <Label>Hành động</Label>
                                                    <Multiselect
                                                        data={actions}
                                                        value={actions.filter(s => filters.actions?.includes(s.value))}
                                                        onChange={selected =>
                                                            this.setState({
                                                                filters: {
                                                                    ...filters,
                                                                    actions: selected.map(s => s.value),
                                                                    messengerId: "",
                                                                },
                                                            })
                                                        }
                                                        textField="label"
                                                        valueField="value"
                                                        placeholder="Chọn hành động"
                                                    />
                                                </Col>

                                                <Col md={3} sm={6} className="pe-2 mb-2">
                                                    <Label>Start Date</Label>
                                                    <DatePicker
                                                        selected={filters?.startDate ? new Date(filters.startDate) : null}
                                                        selectsStart
                                                        startDate={filters?.startDate ? new Date(filters.startDate) : null}
                                                        endDate={filters?.endDate ? new Date(filters.endDate) : null}
                                                        onChange={date => {
                                                            date.setHours(0, 0, 0, 0);
                                                            this.setState({
                                                                filters: {
                                                                    ...filters,
                                                                    startDate: date ? date.toISOString() : "",
                                                                    messengerId: "",
                                                                },
                                                            });
                                                        }}
                                                        dateFormat="yyyy-MM-dd"
                                                    />
                                                </Col>
                                                <Col md={3} sm={6} className="pe-2 mb-2">
                                                    <Label>End Date</Label>
                                                    <DatePicker
                                                        selected={filters?.endDate ? new Date(filters.endDate) : null}
                                                        selectsEnd
                                                        startDate={filters?.startDate ? new Date(filters.startDate) : null}
                                                        endDate={filters?.endDate ? new Date(filters.endDate) : null}
                                                        onChange={date => {
                                                            date.setHours(23, 59, 59, 999);
                                                            this.setState({
                                                                filters: {
                                                                    ...filters,
                                                                    endDate: date ? date.toISOString() : "",
                                                                    messengerId: "",
                                                                },
                                                            });
                                                        }}
                                                        dateFormat="yyyy-MM-dd"
                                                    />
                                                </Col>
                                            </Row>

                                            <Row>
                                                <div className="btn-actions-pane-right">
                                                    <Button
                                                        className="btn-wide me-2 mt-2 btn-dashed"
                                                        color="primary"
                                                        style={{ float: "right" }}
                                                        onClick={async () => {
                                                            await this.setState({ filters: { ...filters, page: 1, messengerId: "" } });
                                                            this.getLogs();
                                                        }}
                                                        disabled={this.state.loading}>
                                                        <FontAwesomeIcon icon={faSearch} className="me-2" />
                                                        Tìm kiếm
                                                    </Button>
                                                </div>
                                            </Row>
                                        </CardBody>
                                    </Card>
                                </Row>
                                <Row>
                                    <Card className="main-card mb-3">
                                        <CardHeader className="">
                                            <CardTitle className="mt-2" tag="h5">
                                                Nhật ký hoạt động
                                            </CardTitle>
                                            <div className="btn-actions-pane-right">
                                                <Input
                                                    name="messengerId"
                                                    value={this.state.filters.messengerId}
                                                    placeholder="Lọc bằng messenger ID"
                                                    onChange={e => {
                                                        const value = e.target.value;
                                                        const match = value.match(/(\d+)/);
                                                        this.setState({
                                                            filters: {
                                                                messengerId: match ? match[0] : "",
                                                                userId: [],
                                                                startDate: "",
                                                                endDate: "",
                                                                page: 1,
                                                                limit: 50,
                                                            },
                                                        });
                                                    }}
                                                    onKeyDown={e => e.key === "Enter" && this.getLogs()}
                                                />
                                            </div>
                                        </CardHeader>
                                        <CardBody>
                                            {this.state.loading ? (
                                                <div className="loader-wrapper d-flex justify-content-center align-items-center w-100 mt-5">
                                                    <Loader type="ball-spin-fade-loader" />
                                                </div>
                                            ) : (
                                                <>
                                                    <VerticalTimeline layout="1-column">
                                                        {this.state.logs.map(log => {
                                                            const dateTime = formatDate(log.createdAt);
                                                            const [fullDate, timePart] = dateTime.split(" ");
                                                            const [day, month, year] = fullDate.split("-");
                                                            const shortDate = `${day}-${month}-${year.slice(-2)}`;

                                                            let link = "";
                                                            let color = "primary";
                                                            if (log.action === "LOGIN") {
                                                                color = "success";
                                                            } else if (log.action === "CREATE_TRANSACTION") {
                                                                link = `/transaction/${log.targetId}`;
                                                                color = "primary";
                                                            } else if (log.action === "CONFIRM_TRANSACTION") {
                                                                link = `/transaction/${log.targetId}`;
                                                                color = "success";
                                                            } else if (log.action === "CANCEL_TRANSACTION") {
                                                                link = `/transaction/${log.targetId}`;
                                                                color = "danger";
                                                            } else if (log.action === "UPDATE_TRANSACTION") {
                                                                link = `/transaction/${log.targetId}`;
                                                                color = "info";
                                                            } else if (log.action === "CREATE_BILL") {
                                                                link = `/bill/${log.targetId}`;
                                                                color = "primary";
                                                            } else if (log.action === "CONFIRM_BILL") {
                                                                link = `/bill/${log.targetId}`;
                                                                color = "success";
                                                            } else if (log.action === "CANCEL_BILL") {
                                                                link = `/bill/${log.targetId}`;
                                                                color = "danger";
                                                            } else if (log.action === "UPDATE_BILL") {
                                                                link = `/bill/${log.targetId}`;
                                                                color = "info";
                                                            } else if (log.action === "SWITCH_BILL") {
                                                                link = `/bill/${log.targetId}`;
                                                                color = "info";
                                                            } else if (log.action === "UPDATE_BOX") {
                                                                link = `/box/${log.targetId}`;
                                                                color = "info";
                                                            } else if (log.action === "UNDO_BOX") {
                                                                link = `/box/${log.targetId}`;
                                                                color = "warning";
                                                            } else if (log.action === "ADD_NOTE") {
                                                                link = `/box/${log.targetId}`;
                                                                color = "primary";
                                                            } else if (log.action === "DELETE_NOTE") {
                                                                link = `/box/${log.targetId}`;
                                                                color = "danger";
                                                            } else if (log.action === "SWITCH_LOCK") {
                                                                link = `/box/${log.targetId}`;
                                                                color = "danger";
                                                            }

                                                            return (
                                                                <VerticalTimelineElement
                                                                    className="vertical-timeline-item"
                                                                    icon={<i className={`badge badge-dot badge-dot-xl bg-${color}`}> </i>}
                                                                    date=<div style={{ textAlign: "center", color: "#495057" }}>
                                                                        {timePart}
                                                                        <br />
                                                                        {shortDate}
                                                                    </div>>
                                                                    <div
                                                                        style={{
                                                                            display: "flex",
                                                                        }}>
                                                                        <div className="ms-1 me-3">
                                                                            <img
                                                                                src={`${SERVER_URL}${
                                                                                    log.userId.avatar
                                                                                        ? log.userId.avatar
                                                                                        : "/images/avatars/avatar.jpg"
                                                                                }`}
                                                                                alt="..."
                                                                                className="rounded-circle"
                                                                                style={{ width: "45px", height: "45px", objectFit: "cover" }}
                                                                            />
                                                                        </div>
                                                                        <div>
                                                                            <h4
                                                                                className="timeline-title"
                                                                                style={{ textTransform: "none" }}
                                                                                dangerouslySetInnerHTML={{
                                                                                    __html: log.details
                                                                                        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
                                                                                        .replace(/\*(.*?)\*/g, "<em>$1</em>")
                                                                                        .replace(
                                                                                            /`(.*?)`/g,
                                                                                            '<code style="color:rgb(73, 81, 190); font-size: 14px;">$1</code>'
                                                                                        ),
                                                                                }}></h4>
                                                                            {link && (
                                                                                <p>
                                                                                    Xem chi tiết tại{" "}
                                                                                    <a href={link} target="_blank" rel="noopener noreferrer">
                                                                                        đây
                                                                                    </a>
                                                                                </p>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </VerticalTimelineElement>
                                                            );
                                                        })}
                                                    </VerticalTimeline>
                                                </>
                                            )}
                                        </CardBody>
                                        <CardFooter className="d-block text-center">
                                            <Row>
                                                <Col md={11} sm={10} xs={12}>
                                                    <PaginationTable
                                                        totalPages={pagination.totalPages}
                                                        currentPage={pagination.currentPage}
                                                        hasPrevPage={pagination.hasPrevPage}
                                                        hasNextPage={pagination.hasNextPage}
                                                        onPageChange={async page => {
                                                            await this.setState({ filters: { ...filters, page } });
                                                            this.getLogs();
                                                        }}
                                                    />
                                                </Col>
                                                <Col md={1} sm={2} xs={12}>
                                                    <Combobox
                                                        data={[50, 100, 200, 500]}
                                                        defaultValue={[50]}
                                                        value={filters.limit}
                                                        onChange={async value => {
                                                            await this.setState({ filters: { ...filters, limit: value, page: 1 } });
                                                            this.getLogs();
                                                        }}
                                                    />
                                                </Col>
                                            </Row>
                                        </CardFooter>
                                    </Card>
                                </Row>
                            </Container>
                        </div>
                    </div>
                </div>
            </Fragment>
        );
    }
}

const mapStateToProps = state => ({});

const mapDispatchToProps = {};

export default connect(mapStateToProps, mapDispatchToProps)(Logs);
