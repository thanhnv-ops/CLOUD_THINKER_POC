import { Button, Card, CardFooter, CardHeader, Col, Input, Modal, ModalBody, ModalFooter, ModalHeader, Row, Table } from "reactstrap";
import Select from "react-select";

import React, { Component } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFacebookMessenger } from "@fortawesome/free-brands-svg-icons";
import { getCryptoBills, getCryptoBillsNoLoad, searchCryptoBills, searchCryptoBillsNoload, setFilters } from "../../../reducers/cryptoBillSlice";
import { connect } from "react-redux";
import { Combobox } from "react-widgets/cjs";
import Loader from "react-loaders";
import PaginationTable from "../../Transactions/Tables/PaginationTable";
import { formatDate } from "../../Transactions/Tables/data";
import { faCheck, faCircle, faExclamationTriangle, faInfoCircle, faLock, faMinus, faMoneyBill } from "@fortawesome/free-solid-svg-icons";
import { cancelCryptoBillService, confirmCryptoBillService } from "../../../services/cryptoBillService";
import { SERVER_URL } from "../../../services/url";
import SweetAlert from "react-bootstrap-sweetalert";
import { Tooltip as ReactTooltip } from "react-tooltip";
import { checkUID } from "../../../services/getInfoService";
import BillStatusBadge from "../../Bills/Tables/StatusBadge";
import { cryptoNum } from "../../../utils/variables";

const statusList = [
    { value: 0, name: "Tất cả" },
    { value: 1, name: "Đang xử lý" },
    { value: 2, name: "Thành công" },
    { value: 3, name: "Hủy" },
    { value: 4, name: "Có ghi chú chưa hoàn thành" },
    { value: 5, name: "Box bị khóa" },
    { value: 9, name: "Bị thiếu thông tin khách hàng" },
];

class CryptoBillsTable extends Component {
    constructor(props) {
        super(props);
        this.state = {
            confirmCryptoBillModal: false,
            confirmCryptoBill: null,
            cancelCryptoBillModal: false,
            alert: false,
            errorMsg: "",
            cancelCryptoBill: null,
            search: "",
            loading: false,
            status: "",
            crypto: [],
        };

        this.toggleConfirmCryptoBill = this.toggleConfirmCryptoBill.bind(this);
        this.toggleCancelCryptoBill = this.toggleCancelCryptoBill.bind(this);
    }

    componentDidMount() {
        this.props.getCryptoBills({});
    }

    toggleConfirmCryptoBill = () => {
        this.setState(
            prevState => ({
                confirmCryptoBillModal: !prevState.confirmCryptoBillModal,
            }),
            () => {
                if (this.state.confirmCryptoBillModal) {
                    document.addEventListener("keydown", this.handleKeyDown);
                } else {
                    document.removeEventListener("keydown", this.handleKeyDown);
                }
            }
        );
    };

    toggleCancelCryptoBill = () => {
        this.setState(
            prevState => ({
                cancelCryptoBillModal: !prevState.cancelCryptoBillModal,
            }),
            () => {
                if (this.state.cancelCryptoBillModal) {
                    document.addEventListener("keydown", this.handleKeyDown);
                } else {
                    document.removeEventListener("keydown", this.handleKeyDown);
                }
            }
        );
    };

    handleKeyDown = e => {
        if (e.key === "Enter") {
            if (this.state.confirmCryptoBillModal) {
                this.handleConfirmCryptoBill();
            } else if (this.state.cancelCryptoBillModal) {
                this.handleCancelCryptoBill();
            }
        }
    };

    componentDidUpdate(prevProps) {
        if (prevProps.filters.page !== this.props.filters.page) {
            this.props.getCryptoBills(this.props.filters);
        }
        if (prevProps.filters.limit !== this.props.filters.limit) {
            if (this.state.search) {
                this.props.searchCryptoBills({
                    search: this.state.search,
                    page: this.props.filters.page,
                    limit: this.props.filters.limit,
                });
            } else this.props.getCryptoBills(this.props.filters);
        }
    }

    handleConfirmCryptoBill = async () => {
        try {
            this.setState({ loading: true });
            await confirmCryptoBillService(this.state.confirmCryptoBill?._id);
            this.props.getCryptoBillsNoLoad(this.props.filters);

            this.toggleConfirmCryptoBill();
            this.setState({ loading: false });
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
            this.toggleConfirmCryptoBill();
            this.setState({ loading: false });
        }
    };

    handleCancelCryptoBill = async () => {
        try {
            this.setState({ loading: true });
            await cancelCryptoBillService(this.state.cancelCryptoBill?._id);
            this.props.getCryptoBillsNoLoad(this.props.filters);
            this.toggleCancelCryptoBill();
            this.setState({ loading: false });
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
            this.toggleCancelCryptoBill();
            this.setState({ loading: false });
        }
    };

    handleSearch = async e => {
        try {
            await this.props.setFilters({
                ...this.props.filters,
                search: this.state.search,
                page: 1,
            });
            await this.props.getCryptoBills(this.props.filters);
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
        }
    };

    handleStatus = async value => {
        try {
            if (value === 0) {
                this.setState({ search: "" });
                await this.props.setFilters({
                    ...this.props.filters,
                    status: [],
                    hasNotes: false,
                    isMissing: false,
                    isLocked: false,
                    search: "",
                    page: 1,
                });
            } else if (value === 4) {
                await this.props.setFilters({
                    ...this.props.filters,
                    status: [],
                    isLocked: false,
                    isMissing: false,
                    hasNotes: true,
                    page: 1,
                });
            } else if (value === 5) {
                await this.props.setFilters({
                    ...this.props.filters,
                    status: [],
                    hasNotes: false,
                    isMissing: false,
                    isLocked: true,
                    page: 1,
                });
            } else if (value === 9) {
                await this.props.setFilters({
                    ...this.props.filters,
                    status: [],
                    hasNotes: false,
                    isLocked: false,
                    isMissing: true,
                    page: 1,
                });
            } else {
                await this.props.setFilters({
                    ...this.props.filters,
                    status: [value],
                    hasNotes: false,
                    isLocked: false,
                    isMissing: false,
                    page: 1,
                });
            }
            await this.props.getCryptoBills(this.props.filters);
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
        }
    };

    handleSearchChange = async e => {
        this.setState({ search: e.target.value });
        try {
            const { value } = e.target;
            if (value.startsWith("https")) {
                const data = await checkUID({ link: value });
                if (data.data.id) {
                    this.setState({ search: data.data.id });
                }
            }
        } catch (error) {
            console.log(error);
        }
    };

    render() {
        let filters = this.props.filters || {
            staffId: [],
            status: [],
            bankId: [],
            minAmount: "",
            maxAmount: "",
            startDate: "",
            endDate: "",
            search: "",
            page: 1,
            limit: 10,
        };
        const { cryptoBills } = this.props;

        const amount = cryptoBills.docs.reduce((sum, item) => {
            return sum + item.amount;
        }, 0);

        const bonus = cryptoBills.docs.reduce((sum, item) => {
            return sum + item.bonus;
        }, 0);

        return (
            <Card className="main-card mb-3">
                {this.props.loading ? (
                    <div className="loader-wrapper d-flex justify-content-center align-items-center w-100 mt-5">
                        <Loader type="ball-spin-fade-loader" />
                    </div>
                ) : (
                    <>
                        <CardHeader className="mt-2">
                            <h3 className="text-center w-100">
                                Tổng cryptoBill: <span className="text-danger fw-bold">{cryptoBills.totalDocs}</span>
                            </h3>
                            <div>
                                <Input
                                    name="search"
                                    value={this.state.search}
                                    placeholder="Tìm kiếm"
                                    onChange={this.handleSearchChange}
                                    onKeyDown={e => e.key === "Enter" && this.handleSearch(e)}
                                />
                            </div>
                        </CardHeader>
                        <Table responsive hover striped bordered className="align-middle mb-0">
                            <thead>
                                <tr>
                                    <th className="text-center">ID</th>
                                    <th className="text-center">Thời gian</th>
                                    <th className="text-center">Loại tiền</th>
                                    <th className="text-center">Số tiền</th>
                                    <th className="text-center">Tiền tip</th>
                                    <th className="text-center" style={{ width: "160px" }}>
                                        <Select
                                            value={
                                                statusList
                                                    .map(option => ({ value: option.value, label: option.name }))
                                                    .find(option => option.value === this.state.status) || null
                                            }
                                            onChange={selected => {
                                                this.setState(prevState => ({ status: selected?.value }));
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
                                    <th className="text-center">Nhân viên</th>
                                    <th className="text-center">Box</th>
                                    <th className="text-center">#</th>
                                </tr>
                            </thead>
                            <tbody>
                                {cryptoBills.docs.map(item => (
                                    <tr>
                                        <td className="text-center text-muted">
                                            <div
                                                style={{
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "space-between",
                                                    width: "100%",
                                                }}>
                                                <FontAwesomeIcon icon={faCircle} color={item.boxId?.buyer ? "#3ac47d" : "#d92550"} />
                                                <p style={{ margin: 0, textAlign: "center", flex: 1 }}>{item._id.slice(-8)}</p>
                                                <FontAwesomeIcon icon={faCircle} color={item.boxId?.seller ? "#3ac47d" : "#d92550"} />
                                            </div>
                                        </td>
                                        <td className="text-center text-muted">{formatDate(item.createdAt)}</td>
                                        <td
                                            className="text-center"
                                            onClick={() => {
                                                navigator.clipboard.writeText(item.wallet);
                                            }}>
                                            <p data-tooltip-id="my-tooltip" data-tooltip-content={item.wallet} className="m-0">
                                                {item.currency}
                                            </p>
                                        </td>
                                        <td className="text-center text-muted">{item.amount / cryptoNum}</td>
                                        <td className="text-center text-muted">{item.bonus / cryptoNum}</td>
                                        <td className="text-center ">
                                            <BillStatusBadge status={item.status} />
                                            {item.boxId?.notes.length > 0 && (
                                                <>
                                                    &nbsp;
                                                    <FontAwesomeIcon
                                                        color="#d92550"
                                                        data-tooltip-id="my-tooltip"
                                                        data-tooltip-content="Có ghi chú chưa hoàn thành"
                                                        icon={faExclamationTriangle}></FontAwesomeIcon>
                                                </>
                                            )}
                                            {item.boxId?.status === "lock" && (
                                                <>
                                                    &nbsp;
                                                    <FontAwesomeIcon
                                                        color="#d92550"
                                                        data-tooltip-id="my-tooltip"
                                                        data-tooltip-content="Box bị khóa"
                                                        icon={faLock}></FontAwesomeIcon>
                                                </>
                                            )}
                                        </td>
                                        <td className="text-center text-muted">
                                            <img
                                                className="rounded-circle"
                                                data-tooltip-id="my-tooltip"
                                                data-tooltip-content={item.staffId.name_staff}
                                                src={`${SERVER_URL}${item.staffId.avatar ? item.staffId.avatar : "/images/avatars/avatar.jpg"}`}
                                                alt={item.staffId.name_staff}
                                                style={{ width: 40, height: 40, objectFit: "cover" }}
                                            />
                                        </td>
                                        <td className="text-center">
                                            <a
                                                href={
                                                    // item.boxId?.isEncrypted
                                                    //     ? `https://www.messenger.com/e2ee/t/${item.boxId?.messengerId}`
                                                    //     : `https://www.messenger.com/t/${item.boxId?.messengerId}`
                                                    `https://m.me/${item.boxId?.messengerId}`
                                                }
                                                rel="noreferrer"
                                                target="_blank">
                                                <FontAwesomeIcon icon={faFacebookMessenger} size="lg" color="#0084FF" />
                                            </a>
                                        </td>
                                        <td className="text-center text-muted">
                                            {item.status === 1 && (
                                                <>
                                                    <button
                                                        className="btn btn-sm btn-success me-1 mb-1"
                                                        data-tooltip-id="my-tooltip"
                                                        data-tooltip-content="Xác nhận giao dịch"
                                                        onClick={() => {
                                                            this.setState({ confirmCryptoBill: item });
                                                            this.toggleConfirmCryptoBill();
                                                        }}>
                                                        <FontAwesomeIcon icon={faCheck} color="#fff" size="3xs" />
                                                    </button>
                                                </>
                                            )}
                                            <a
                                                href={`/crypto-bill/${item._id}`}
                                                className="btn btn-sm btn-info me-1 mb-1"
                                                data-tooltip-id="my-tooltip"
                                                data-tooltip-content="Xem chi tiết giao dịch">
                                                <FontAwesomeIcon icon={faMoneyBill} color="#fff" size="3xs" />
                                            </a>
                                            <a
                                                href={`/crypto-box/${item.boxId?._id}`}
                                                className="btn btn-sm btn-light me-1 mb-1"
                                                data-tooltip-id="my-tooltip"
                                                data-tooltip-content="Xem chi tiết box">
                                                <FontAwesomeIcon icon={faInfoCircle} color="#000" size="3xs" />
                                            </a>
                                            {item.status === 1 && (
                                                <>
                                                    <button
                                                        className="btn btn-sm btn-danger me-1 mb-1"
                                                        data-tooltip-id="my-tooltip"
                                                        data-tooltip-content="Huỷ giao dịch"
                                                        onClick={() => {
                                                            this.setState({ cancelCryptoBill: item });
                                                            this.toggleCancelCryptoBill();
                                                        }}>
                                                        <FontAwesomeIcon icon={faMinus} color="#fff" size="3xs" />
                                                    </button>
                                                </>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                <tr className="fw-bold">
                                    <td></td>
                                    <td></td>
                                    <td></td>
                                    <td className="text-center">{amount / cryptoNum}</td>
                                    <td className="text-center">{bonus / cryptoNum}</td>
                                    <td></td>
                                    <td></td>
                                    <td></td>
                                    <td></td>
                                </tr>
                            </tbody>
                        </Table>
                        <CardFooter className="d-block text-center">
                            <Row>
                                <Col md={11}>
                                    <PaginationTable
                                        totalPages={cryptoBills.totalPages}
                                        currentPage={cryptoBills.page}
                                        hasPrevPage={cryptoBills.hasPrevPage}
                                        hasNextPage={cryptoBills.hasNextPage}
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
                <Modal isOpen={this.state.confirmCryptoBillModal} toggle={this.toggleConfirmCryptoBill} className={this.props.className}>
                    <ModalHeader toggle={this.toggleConfirmCryptoBill}>
                        <span style={{ fontWeight: "bold" }}>Xác nhận cryptoBill</span>
                    </ModalHeader>
                    <ModalBody>
                        Loại tiền: {this.state.confirmCryptoBill?.currency} <br />
                        Ví: {this.state.confirmCryptoBill?.wallet} <br />
                        Số tiền:{" "}
                        <span className="fw-bold text-danger">
                            {this.state.confirmCryptoBill?.amount / cryptoNum} USDT
                        </span>
                        <br />
                        Cho: {this.state.confirmCryptoBill?.typeTransfer === "buyer" ? "Người mua" : "Người bán"}
                        <br />
                    </ModalBody>

                    <ModalFooter>
                        <Button color="link" onClick={this.toggleConfirmCryptoBill}>
                            Cancel
                        </Button>
                        <Button color="primary" onClick={this.handleConfirmCryptoBill} disabled={this.state.loading}>
                            {this.state.loading ? "Đang xác nhận..." : "Xác nhận"}
                        </Button>{" "}
                    </ModalFooter>
                </Modal>
                <Modal isOpen={this.state.cancelCryptoBillModal} toggle={this.toggleCancelCryptoBill} className={this.props.className}>
                    <ModalHeader toggle={this.toggleCancelCryptoBill}>
                        <span style={{ fontWeight: "bold" }}>Huỷ cryptoBill</span>
                    </ModalHeader>
                    <ModalBody>
                        Loại tiền: {this.state.cancelCryptoBill?.currency} <br />
                        Ví: {this.state.cancelCryptoBill?.wallet} <br />
                        Số tiền:{" "}
                        <span className="fw-bold text-danger">
                            {this.state.cancelCryptoBill?.amount / cryptoNum} USDT
                        </span>
                        <br />
                        Cho: {this.state.cancelCryptoBill?.typeTransfer === "buyer" ? "Người mua" : "Người bán"}
                    </ModalBody>

                    <ModalFooter>
                        <Button color="link" onClick={this.toggleCancelCryptoBill}>
                            Cancel
                        </Button>
                        <Button color="primary" onClick={this.handleCancelCryptoBill} disabled={this.state.loading}>
                            {this.state.loading ? "Đang xác nhận..." : "Xác nhận"}
                        </Button>{" "}
                    </ModalFooter>
                </Modal>
                <SweetAlert title={this.state.errorMsg} show={this.state.alert} type="error" onConfirm={() => this.setState({ alert: false })} />
                <ReactTooltip id="my-tooltip" place="bottom" />
            </Card>
        );
    }
}

const mapStateToProps = state => ({
    cryptoBills: state.cryptoBill.cryptoBills,
    loading: state.cryptoBill.loading,
    filters: state.cryptoBill.filters,
});

const mapDispatchToProps = {
    getCryptoBills,
    getCryptoBillsNoLoad,
    setFilters,
    searchCryptoBills,
    searchCryptoBillsNoload,
};

export default connect(mapStateToProps, mapDispatchToProps)(CryptoBillsTable);
