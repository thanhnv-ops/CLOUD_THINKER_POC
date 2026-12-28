import { Button, Card, CardFooter, CardHeader, Modal, ModalBody, ModalFooter, ModalHeader, Table } from "reactstrap";

import React, { Component } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFacebookMessenger } from "@fortawesome/free-brands-svg-icons";
import { getCryptoBills, setFilters } from "../../../reducers/cryptoBillSlice";
import { connect } from "react-redux";
import Loader from "react-loaders";
import CryptoBillStatusBadge from "../../Bills/Tables/StatusBadge";
import { formatDate } from "../../Transactions/Tables/data";
import { faCheck, faExclamationTriangle, faLock, faMinus, faMoneyBill } from "@fortawesome/free-solid-svg-icons";
import SweetAlert from "react-bootstrap-sweetalert";

import { cancelCryptoBillService, confirmCryptoBillService, createCryptoBill } from "../../../services/cryptoBillService";
import { getBoxById, getBoxByIdNoLoad } from "../../../reducers/cryptoBoxTransactionSlice";
import { SERVER_URL } from "../../../services/url";
import { Tooltip as ReactTooltip } from "react-tooltip";
import CreateCryptoBillModal from "../../../components/Modals/CreateCryptoBillModal";
import { cryptoNum } from "../../../utils/variables";

class CryptoBillsTable extends Component {
    constructor(props) {
        super(props);
        this.state = {
            modal: false,
            confirmCryptoBillModal: false,
            cancelCryptoBillModal: false,
            isBuyerToggleOn: false,
            isSellerToggleOn: false,
            confirmCryptoBill: null,
            cancelCryptoBill: null,
            alert: false,
            loading: false,
            errorMsg: "",
            buyerScam: false,
            sellerScam: false,
            buyer: {
                wallet: "",
                currency: "",
                amount: "",
                bonus: 0,
            },
            seller: {
                wallet: "",
                currency: "",
                amount: "",
                bonus: 0,
            },
        };

        this.toggle = this.toggle.bind(this);
        this.toggleConfirmCryptoBill = this.toggleConfirmCryptoBill.bind(this);
        this.toggleCancelCryptoBill = this.toggleCancelCryptoBill.bind(this);
        this.handleBuyerClick = this.handleBuyerClick.bind(this);
        this.handleSellerClick = this.handleSellerClick.bind(this);
    }

    componentDidMount() {
        document.addEventListener("keydown", this.handleKeyDown);
    }

    componentWillUnmount() {
        document.removeEventListener("keydown", this.handleKeyDown);
    }

    componentDidUpdate(prevProps, prevState) {}

    handleKeyDown = e => {
        if (e.key === "Enter" && !this.state.alert.loading) {
            if (this.state.confirmCryptoBillModal) {
                this.handleConfirmCryptoBill();
            } else if (this.state.cancelCryptoBillModal) {
                this.handleCancelCryptoBill();
            }
        }
    };

    toggle = () => {
        this.setState(prevState => ({
            modal: !prevState.modal,
        }));
    };

    toggleConfirmCryptoBill = () => {
        this.setState(prevState => ({
            confirmCryptoBillModal: !prevState.confirmCryptoBillModal,
        }));
    };

    toggleCancelCryptoBill = () => {
        this.setState(prevState => ({
            cancelCryptoBillModal: !prevState.cancelCryptoBillModal,
        }));
    };

    handleBuyerClick = () => {
        this.setState(prevState => ({
            isBuyerToggleOn: !prevState.isBuyerToggleOn,
        }));
    };

    handleSellerClick = () => {
        this.setState(prevState => ({
            isSellerToggleOn: !prevState.isSellerToggleOn,
        }));
    };

    handleSubmit = async e => {
        try {
            e.preventDefault();
            this.setState({ loading: true });
            let data = {
                boxId: this.props.boxId,
                buyer: null,
                seller: null,
            };
            if (this.state.isBuyerToggleOn) data.buyer = this.state.buyer;
            if (this.state.isSellerToggleOn) data.seller = this.state.seller;
            if (this.state.isBuyerToggleOn || this.state.isSellerToggleOn) {
                const res = await createCryptoBill(data);
                if (res.buyerBill) window.location.href = `/crypto-bill/${res.buyerBill._id}`;
                else window.location.href = `/crypto-bill/${res.sellerBill._id}`;
            }
            this.setState({ loading: false });
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
            this.setState({ loading: false });
            this.toggle();
        }
    };

    handleSwitch = async () => {
        this.setState({ loading: true });
        await this.setState(prevState => ({
            buyer: prevState.seller,

            seller: prevState.buyer,
        }));
        this.setState({ loading: false });
    };

    handleConfirmCryptoBill = async () => {
        try {
            this.setState({ loading: true });
            await confirmCryptoBillService(this.state.confirmCryptoBill?._id);
            this.props.getBoxByIdNoLoad(this.props.boxId);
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
            this.props.getBoxByIdNoLoad(this.props.boxId);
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

    handlePartyDataChange = (partyType, changes) => {
        this.setState(prevState => ({
            [partyType]: {
                ...prevState[partyType],
                ...changes,
            },
        }));
    };

    render() {
        const { cryptoBills } = this.props;

        const amount = cryptoBills.reduce((sum, item) => {
            return sum + item.amount;
        }, 0);
        const bonus = cryptoBills.reduce((sum, item) => {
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
                            <span className="d-inline-block mb-2 me-2">
                                <Button color="info" onClick={this.toggle}>
                                    Tạo bill thanh khoản
                                </Button>
                                <CreateCryptoBillModal
                                    isOpen={this.state.modal}
                                    toggle={this.toggle}
                                    loading={this.state.loading}
                                    boxAmount={this.props.totalAmount}
                                    tags={null}
                                    updateTagData={null}
                                    onUpdateTagChange={this.handleUpdateTagChange}
                                    isBuyerToggleOn={this.state.isBuyerToggleOn}
                                    isSellerToggleOn={this.state.isSellerToggleOn}
                                    onBuyerToggle={this.handleBuyerClick}
                                    onSellerToggle={this.handleSellerClick}
                                    buyerData={this.state.buyer}
                                    sellerData={this.state.seller}
                                    onPartyDataChange={this.handlePartyDataChange}
                                    buyerSender={this.props.buyer}
                                    sellerSender={this.props.seller}
                                    getLoading={this.state.loading}
                                    onRefreshFb={() => {}}
                                    buyerScam={this.state.buyerScam}
                                    sellerScam={this.state.sellerScam}
                                    onCreateBill={this.handleSubmit}
                                    onSwitch={this.handleSwitch}
                                />
                            </span>
                        </CardHeader>
                        <Table responsive hover striped bo className="align-middle mb-0">
                            <thead>
                                <tr>
                                    <th className="text-center">ID</th>
                                    <th className="text-center">Thời gian</th>
                                    <th className="text-center">Loại tiền</th>
                                    <th className="text-center">Số tiền</th>
                                    <th className="text-center">Tiền tip</th>
                                    <th className="text-center">Trạng thái</th>
                                    <th className="text-center">Nhân viên</th>
                                    <th className="text-center">Box</th>
                                    <th className="text-center">#</th>
                                </tr>
                            </thead>
                            <tbody>
                                {cryptoBills.map(item => (
                                    <tr>
                                        <td className="text-center ">{item._id.slice(-8)}</td>
                                        <td className="text-center ">{formatDate(item.createdAt)}</td>
                                        <td
                                            className="text-center"
                                            onClick={() => {
                                                navigator.clipboard.writeText(item.wallet);
                                            }}>
                                            <p data-tooltip-id="my-tooltip" data-tooltip-content={item.wallet} className="m-0">
                                                {item.currency}
                                            </p>
                                        </td>
                                        <td className="text-center ">{item.amount / cryptoNum}</td>
                                        <td className="text-center ">{item.bonus / cryptoNum}</td>
                                        <td className="text-center ">
                                            <CryptoBillStatusBadge status={item.status} />
                                            &nbsp;
                                            {item.boxId.notes.length > 0 && (
                                                <FontAwesomeIcon
                                                    data-tooltip-id="my-tooltip"
                                                    data-tooltip-content="Có ghi chú chưa hoàn thành"
                                                    color="#d92550"
                                                    icon={faExclamationTriangle}></FontAwesomeIcon>
                                            )}
                                            {item.boxId.status === "lock" && (
                                                <FontAwesomeIcon
                                                    data-tooltip-id="my-tooltip"
                                                    data-tooltip-content="Box bị khóa"
                                                    color="#d92550"
                                                    icon={faLock}></FontAwesomeIcon>
                                            )}
                                        </td>
                                        <td className="text-center ">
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
                                                    // item.boxId.isEncrypted
                                                    //     ? `https://www.messenger.com/e2ee/t/${item.boxId.messengerId}`
                                                    //     : `https://www.messenger.com/t/${item.boxId.messengerId}`
                                                    `https://m.me/${item.boxId.messengerId}`
                                                }
                                                rel="noreferrer"
                                                target="_blank">
                                                <FontAwesomeIcon icon={faFacebookMessenger} size="lg" color="#0084FF" />
                                            </a>
                                        </td>
                                        <td className="text-center ">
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
                        <CardFooter className="d-block text-center"></CardFooter>
                        <Modal isOpen={this.state.confirmCryptoBillModal} toggle={this.toggleConfirmCryptoBill} className={this.props.className}>
                            <ModalHeader toggle={this.toggleConfirmCryptoBill}>
                                <span style={{ fontWeight: "bold" }}>Xác nhận cryptoBill</span>
                            </ModalHeader>
                            <ModalBody>
                                Loại tiền: {this.state.confirmCryptoBill?.currency} <br />
                                Ví: {this.state.confirmCryptoBill?.wallet} <br />
                                Số tiền: <span className="fw-bold text-danger">{this.state.confirmCryptoBill?.amount / cryptoNum} USDT</span>
                                <br />
                                Cho: {this.state.confirmCryptoBill?.typeTransfer === "buyer" ? "Người mua" : "Người bán"}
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
                                Số tiền: <span className="fw-bold text-danger">{this.state.cancelCryptoBill?.amount / cryptoNum} USDT</span>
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
                    </>
                )}
                <SweetAlert title={this.state.errorMsg} show={this.state.alert} type="error" onConfirm={() => this.setState({ alert: false })} />
                <ReactTooltip id="my-tooltip" place="bottom" />
            </Card>
        );
    }
}

const mapStateToProps = state => ({
    totalAmount: state.cryptoBox.box ? state.cryptoBox.box.amount : 0,
    boxId: state.cryptoBox.box ? state.cryptoBox.box._id : "",
    messengerId: state.cryptoBox.box ? state.cryptoBox.box.messengerId : "",
    cryptoBills: state.cryptoBox.box ? state.cryptoBox.box.bills : [],
    loading: state.cryptoBox.loading,
    buyer: state.cryptoBox.box ? state.cryptoBox.box.buyer : null,
    seller: state.cryptoBox.box ? state.cryptoBox.box.seller : null,
});

const mapDispatchToProps = {
    getCryptoBills,
    setFilters,
    getBoxById,
    getBoxByIdNoLoad,
};

export default connect(mapStateToProps, mapDispatchToProps)(CryptoBillsTable);
