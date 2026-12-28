import { Card, CardFooter, CardHeader, Col, Input, Row, Table } from "reactstrap";

import React, { Component } from "react";
import { connect } from "react-redux";
import Loader from "react-loaders";
import { Combobox } from "react-widgets/cjs";
import { getBoxTransactions, getBoxTransactionsNoLoad, resetFilters, setFilters } from "../../../reducers/cryptoBoxTransactionSlice";
import Select from "react-select";
import { Tooltip as ReactTooltip } from "react-tooltip";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faExclamationTriangle, faInfoCircle } from "@fortawesome/free-solid-svg-icons";
import { formatDate } from "../../Transactions/Tables/data";
import { SERVER_URL } from "../../../services/url";
import { findColorByValue } from "../../Tag/Tables";
import { faFacebookMessenger } from "@fortawesome/free-brands-svg-icons";
import PaginationTable from "../../Transactions/Tables/PaginationTable";
import { checkUID } from "../../../services/getInfoService";
import { cryptoNum } from "../../../utils/variables";
import AvatarImage from "../../../components/Image";

const statusList = [
    { value: "all", name: "Tất cả" },
    { value: "active", name: "Đang hoạt động" },
    { value: "lock", name: "Bị khóa" },
    { value: "complete", name: "Hoàn thành" },
    { value: "draft", name: "Nháp" },
    { value: "note", name: "Có ghi chú chưa hoàn thành" },
];

class BoxesTable extends Component {
    constructor(props) {
        super(props);
        this.state = {
            loading: false,
        };
    }

    componentDidMount() {
        this.props.getBoxTransactions({});
    }

    componentDidUpdate(prevProps) {
        if (prevProps.filters.page !== this.props.filters.page) {
            this.props.getBoxTransactions(this.props.filters);
        }
        if (prevProps.filters.limit !== this.props.filters.limit) {
            this.props.getBoxTransactions(this.props.filters);
        }
    }

    handleStatus = async value => {
        try {
            if (value === "all") {
                await this.props.setFilters({
                    ...this.props.filters,
                    status: [],
                    hasNotes: false,
                    messengerId: "",
                    page: 1,
                });
            } else if (value === "note") {
                await this.props.setFilters({
                    ...this.props.filters,
                    status: [],
                    hasNotes: true,
                    messengerId: "",
                    page: 1,
                });
            } else {
                await this.props.setFilters({
                    ...this.props.filters,
                    status: [value],
                    hasNotes: false,
                    messengerId: "",
                    page: 1,
                });
            }

            await this.props.getBoxTransactions(this.props.filters);
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
        }
    };

    handleSearchChange = async e => {
        const match = e.target.value.match(/[\d\n]+/g);
        this.props.setFilters({
            tags: [],
            status: [],
            minAmount: "",
            maxAmount: "",
            startDate: "",
            endDate: "",
            messengerId: match ? match[0] : "",
            page: 1,
            limit: 10,
        });

        try {
            const { value } = e.target;
            if (value.includes("facebook.com/")) {
                const data = await checkUID({ link: value });
                if (data.data.id) {
                    this.props.setFilters({
                        tags: [],
                        status: [],
                        minAmount: "",
                        maxAmount: "",
                        startDate: "",
                        endDate: "",
                        messengerId: data.data.id,
                        page: 1,
                        limit: 10,
                    });
                    return;
                }
            }
        } catch (error) {
            console.log(error);
        }
    };

    render() {
        const { loading, boxes, filters } = this.props;
        return (
            <Card className="main-card mb-3">
                {loading ? (
                    <div className="loader-wrapper d-flex justify-content-center align-items-center w-100 mt-5">
                        <Loader type="ball-spin-fade-loader" />
                    </div>
                ) : (
                    <>
                        <CardHeader className="mt-2">
                            <h3 className="text-center w-100">
                                Tổng box: <span className="text-danger fw-bold">{boxes.totalDocs}</span>
                            </h3>
                            <div>
                                <Input
                                    name="search"
                                    value={filters.messengerId || ""}
                                    placeholder="Search by ID"
                                    onChange={this.handleSearchChange}
                                    onKeyDown={e => e.key === "Enter" && this.props.getBoxTransactions(this.props.filters)}
                                />
                            </div>
                        </CardHeader>
                        <Table responsive hover striped borderless className="align-middle mb-0">
                            <thead>
                                <tr>
                                    <th className="text-center">Messenger ID</th>
                                    <th className="text-center">Thời gian</th>
                                    <th className="text-center">Tiền trong box</th>
                                    <th className="text-center" style={{ width: "180px" }}>
                                        <Select
                                            value={
                                                statusList
                                                    .map(option => ({ value: option.value, label: option.name }))
                                                    .find(option => option.value === this.state.status) || null
                                            }
                                            onChange={selected => {
                                                this.setState({ status: selected?.value });
                                                this.handleStatus(selected?.value);
                                            }}
                                            options={statusList.map(option => ({
                                                value: option.value,
                                                label: option.name,
                                            }))}
                                            placeholder="Trạng thái ..."
                                            styles={{
                                                control: provided => ({
                                                    ...provided,
                                                    width: 150,
                                                    minHeight: 30,
                                                }),
                                                menuPortal: base => ({ ...base, zIndex: 9999 }),
                                            }}
                                            menuPortalTarget={document.body}
                                        />
                                    </th>
                                    <th className="text-center">Bên mua</th>
                                    <th className="text-center">Bên bán</th>
                                    <th className="text-center">Box</th>
                                    <th className="text-center">Tags</th>
                                    <th className="text-center">#</th>
                                </tr>
                            </thead>
                            <tbody>
                                {boxes.docs.map(item => (
                                    <tr>
                                        <td className="text-center text-muted">{item.messengerId}</td>
                                        <td className="text-center">{formatDate(item.createdAt)}</td>
                                        <td className="text-center">{item.amount / cryptoNum}</td>
                                        <td className="text-center text-muted">
                                            {item.status === "active" && <span className={`badge bg-primary`}>đang hoạt động</span>}
                                            {item.status === "complete" && <span className={`badge bg-success`}>hoàn thành</span>}
                                            {item.status === "lock" && <span className={`badge bg-danger`}>bị khóa</span>}
                                            {item.status === "draft" && <span className={`badge bg-secondary`}>nháp</span>}
                                            {item.notes.length > 0 && (
                                                <>
                                                    &nbsp;
                                                    <FontAwesomeIcon
                                                        color="#d92550"
                                                        data-tooltip-id="my-tooltip"
                                                        data-tooltip-content="Có ghi chú chưa hoàn thành"
                                                        icon={faExclamationTriangle}></FontAwesomeIcon>
                                                </>
                                            )}
                                        </td>
                                        <td className="text-center">
                                            {item.buyer && (
                                                <a href={`https://www.facebook.com/${item.buyer.facebookId}`} target="_blank" rel="noreferrer">
                                                    <div data-tooltip-id="my-tooltip" data-tooltip-content={item.buyer?.nameCustomer}>
                                                        <AvatarImage
                                                            src={
                                                                item.buyer?.avatar
                                                                    ? item.buyer.avatar
                                                                    : `${SERVER_URL}/images/avatars/null_avatar.png`
                                                            }
                                                            name={item.buyer?.nameCustomer}
                                                            facebookId={item.buyer?.facebookId}
                                                            size={38}
                                                        />
                                                    </div>
                                                </a>
                                            )}
                                        </td>
                                        <td className="text-center">
                                            {item.seller && (
                                                <a href={`https://www.facebook.com/${item.seller.facebookId}`} target="_blank" rel="noreferrer">
                                                    <div data-tooltip-id="my-tooltip" data-tooltip-content={item.seller?.nameCustomer}>
                                                        <AvatarImage
                                                            src={
                                                                item.seller?.avatar
                                                                    ? item.seller.avatar
                                                                    : `${SERVER_URL}/images/avatars/null_avatar.png`
                                                            }
                                                            name={item.seller?.nameCustomer}
                                                            facebookId={item.seller?.facebookId}
                                                            size={38}
                                                        />
                                                    </div>
                                                </a>
                                            )}
                                        </td>
                                        <td className="text-center">
                                            <a
                                                href={
                                                    // item.isEncrypted
                                                    //     ? `https://www.messenger.com/e2ee/t/${item.messengerId}`
                                                    //     : `https://www.messenger.com/t/${item.messengerId}`
                                                    `https://m.me/${item.messengerId}`
                                                }
                                                rel="noreferrer"
                                                target="_blank">
                                                <FontAwesomeIcon icon={faFacebookMessenger} size="lg" color="#0084FF" />
                                            </a>
                                        </td>
                                        <td className="text-center text-muted">
                                            {item.tags.map(tag => (
                                                <>
                                                    <span className={`badge`} style={{ backgroundColor: findColorByValue(tag.color) }}>
                                                        {tag.name}
                                                    </span>
                                                    &nbsp;
                                                </>
                                            ))}
                                        </td>
                                        <td className="text-center">
                                            <a
                                                href={`/crypto-box/${item._id}`}
                                                className="btn btn-sm btn-light me-1 mb-1"
                                                data-tooltip-id="my-tooltip"
                                                data-tooltip-content="Xem chi tiết box">
                                                <FontAwesomeIcon icon={faInfoCircle} color="#000" size="3xs" />
                                            </a>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                        <CardFooter className="d-block text-center">
                            <Row className="mt-2">
                                <Col md={11}>
                                    <PaginationTable
                                        totalPages={boxes.totalPages}
                                        currentPage={boxes.page}
                                        hasPrevPage={boxes.hasPrevPage}
                                        hasNextPage={boxes.hasNextPage}
                                        onPageChange={page => {
                                            this.props.setFilters({
                                                ...filters,
                                                page,
                                            });
                                        }}
                                    />
                                </Col>
                                <Col md={1}>
                                    <Combobox
                                        data={[10, 20, 30, 50, 100]}
                                        defaultValue={[10]}
                                        value={filters.limit}
                                        onChange={value => {
                                            this.props.setFilters({
                                                ...filters,
                                                limit: value,
                                            });
                                        }}
                                    />
                                </Col>
                            </Row>
                        </CardFooter>
                    </>
                )}
                <ReactTooltip id="my-tooltip" place="bottom" />
            </Card>
        );
    }
}

const mapStateToProps = state => ({
    boxes: state.cryptoBox.boxes,
    loading: state.cryptoBox.loading,
    filters: state.cryptoBox.filter,
});

const mapDispatchToProps = {
    getBoxTransactions,
    getBoxTransactionsNoLoad,
    setFilters,
    resetFilters,
};

export default connect(mapStateToProps, mapDispatchToProps)(BoxesTable);
