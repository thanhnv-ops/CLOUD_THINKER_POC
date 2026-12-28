import React, { Component } from "react";

import { Card, CardBody } from "reactstrap";

import { connect } from "react-redux";
import { VerticalTimeline, VerticalTimelineElement } from "react-vertical-timeline-component";
import { fetchLogs } from "../../../services/logService";
import { formatDate } from "../../Transactions/Tables/data";
import { SERVER_URL } from "../../../services/url";

class LogBox extends Component {
    constructor(props) {
        super(props);
        this.state = {
            logs: [],
            staffs: [],
            loading: false,
        };
    }

    componentDidMount() {
        this.getLogs();
    }

    getLogs = async () => {
        try {
            this.setState({ loading: true });
            const res = await fetchLogs({ cryptoMessengerId: this.props.messengerId });
            this.setState({ logs: res.data, loading: false });
        } catch (error) {
            console.error(error);
            this.setState({ loading: false });
        }
    };

    updateScreenSize = () => {
        this.setState({ isMobile: window.innerWidth < 768 });
    };

    render() {
        return (
            <Card className="main-card mb-3">
                <CardBody>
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
                            } else if (log.action === "CREATE_CRYPTO_TRANSACTION") {
                                link = `/crypto-transaction/${log.targetId}`;
                                color = "primary";
                            } else if (log.action === "CONFIRM_CRYPTO_TRANSACTION") {
                                link = `/crypto-transaction/${log.targetId}`;
                                color = "success";
                            } else if (log.action === "CANCEL_CRYPTO_TRANSACTION") {
                                link = `/crypto-transaction/${log.targetId}`;
                                color = "danger";
                            } else if (log.action === "UPDATE_CRYPTO_TRANSACTION") {
                                link = `/crypto-transaction/${log.targetId}`;
                                color = "info";
                            } else if (log.action === "CREATE_CRYPTO_BILL") {
                                link = `/crypto-bill/${log.targetId}`;
                                color = "primary";
                            } else if (log.action === "CONFIRM_CRYPTO_BILL") {
                                link = `/crypto-bill/${log.targetId}`;
                                color = "success";
                            } else if (log.action === "CANCEL_CRYPTO_BILL") {
                                link = `/crypto-bill/${log.targetId}`;
                                color = "danger";
                            } else if (log.action === "UPDATE_CRYPTO_BILL") {
                                link = `/crypto-bill/${log.targetId}`;
                                color = "info";
                            } else if (log.action === "SWITCH_CRYPTO_BILL") {
                                link = `/crypto-bill/${log.targetId}`;
                                color = "info";
                            } else if (log.action === "UPDATE_CRYPTO_BOX") {
                                link = `/crypto-box/${log.targetId}`;
                                color = "info";
                            } else if (log.action === "UNDO_CRYPTO_BOX") {
                                link = `/crypto-box/${log.targetId}`;
                                color = "warning";
                            } else if (log.action === "ADD_CRYPTO_NOTE") {
                                link = `/crypto-box/${log.targetId}`;
                                color = "primary";
                            } else if (log.action === "DELETE_CRYPTO_NOTE") {
                                link = `/crypto-box/${log.targetId}`;
                                color = "danger";
                            } else if (log.action === "SWITCH_CRYPTO_LOCK") {
                                link = `/crypto-box/${log.targetId}`;
                                color = "danger";
                            } else return null;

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
                                                src={`${SERVER_URL}${log.userId.avatar ? log.userId.avatar : "/images/avatars/avatar.jpg"}`}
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
                                                        .replace(/`(.*?)`/g, '<code style="color:rgb(73, 81, 190); font-size: 14px;">$1</code>'),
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
                </CardBody>
            </Card>
        );
    }
}

const mapStateToProps = state => ({
    boxId: state.cryptoBox.box ? state.cryptoBox.box._id : "",
    messengerId: state.cryptoBox.box ? state.cryptoBox.box.messengerId : "",
});

const mapDispatchToProps = {};

export default connect(mapStateToProps, mapDispatchToProps)(LogBox);
