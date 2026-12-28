import { Button, Card, CardHeader, Col, Input, Label, Modal, ModalBody, ModalFooter, ModalHeader, Row, Table } from "reactstrap";
import Select from "react-select";

import React, { Component } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFacebookMessenger } from "@fortawesome/free-brands-svg-icons";
import { connect } from "react-redux";
import Loader from "react-loaders";
import { faCheck, faCircle, faExclamationTriangle, faLock, faMinus, faPen, faPlus, faUndoAlt } from "@fortawesome/free-solid-svg-icons";
import { getBoxById, getBoxByIdNoLoad, undoBox } from "../../../reducers/cryptoBoxTransactionSlice";
import {
    cancelCryptoTransaction,
    confirmCryptoTransaction,
    createCryptoTransaction,
    updateCryptoTransaction,
} from "../../../services/cryptoTransactionService";
import { withRouter } from "../../../utils/withRouter";
import cx from "classnames";
import { typeFee } from "../../CreateCryptoTransaction";
import { SERVER_URL } from "../../../services/url";
import SweetAlert from "react-bootstrap-sweetalert";
import { Tooltip as ReactTooltip } from "react-tooltip";
import CryptoTransactionModal from "../../../components/Modals/CryptoTransactionModal";
import ConfirmCryptoTransactionModal from "../../../components/Modals/ConfirmCryptoTransactionModal";
import UpdateTransactionModal from "../../../components/Modals/UpdateCryptoTransactionModal";
import CreateCryptoBillModal from "../../../components/Modals/CreateCryptoBillModal";
import StatusBadge from "../../Transactions/Tables/StatusBadge";
import { formatDate } from "../../Transactions/Tables/data";
import { createCryptoBill } from "../../../services/cryptoBillService";
import { fetchTrueCrypto } from "../../../services/cryptoServce";
import { fetchCryptoFee } from "../../../services/cryptoFeeService";
import { cryptoNum } from "../../../utils/variables";

class CryptoTransactionsTable extends Component {
    constructor(props, context) {
        super(props, context);
        this.state = {
            isMobile: window.innerWidth < 768,
            fee: [],
            show: false,
            modal: false,
            undoModal: false,
            createModal: false,
            updateModal: false,
            cancelModal: false,
            confirmCryptoTransactionModal: false,
            confirmCryptoTransaction: null,
            undoCryptoTransaction: null,
            updateCryptoTransaction: null,
            cancelCryptoTransaction: null,
            loading: false,
            textCopy: "",
            copied: false,
            alert: false,
            errorMsg: "",
            isBuyerToggleOn: false,
            isSellerToggleOn: false,
            buyerScam: false,
            sellerScam: false,
            crypto: [],
            boxAmount: this.props.totalAmount || 0,
            input: {
                amount: "",
                cryptoId: this.props.cryptoTransactions[0]?.cryptoId._id || "",
                bonus: 0,
                fee: "",
                messengerId: this.props.messengerId,
                typeFee: "buyer",
                typeBox: "facebook",
            },
            update: {
                amount: 0,
                cryptoId: "",
                bonus: 0,
                fee: 0,
                messengerId: "",
                typeFee: "buyer",
                typeBox: "facebook",
                isEncrypted: false,
            },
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
        this.toggleUndo = this.toggleUndo.bind(this);
        this.toggleConfirmCryptoTransaction = this.toggleConfirmCryptoTransaction.bind(this);
        this.toggleCreate = this.toggleCreate.bind(this);
        this.toggleUpdate = this.toggleUpdate.bind(this);
        this.toggleCancel = this.toggleCancel.bind(this);
        this.handleBuyerClick = this.handleBuyerClick.bind(this);
        this.handleSellerClick = this.handleSellerClick.bind(this);
    }

    componentDidMount() {
        window.addEventListener("resize", this.updateScreenSize);
        this.getFee();
        this.getCrypto();
        document.addEventListener("keydown", this.handleKeyDown);
    }

    componentWillUnmount() {
        document.removeEventListener("keydown", this.handleKeyDown);
        window.removeEventListener("resize", this.updateScreenSize);
    }

    handleKeyDown = e => {
        if (e.key === "Enter" && !this.state.loading) {
            if (this.state.confirmCryptoTransactionModal) {
                this.handleConfirmCryptoTransaction();
            } else if (this.state.cancelModal) {
                this.handleCancel();
            } else if (this.state.undoModal) {
                this.handleUndo();
            }
        }
    };

    getCrypto = async () => {
        const res = await fetchTrueCrypto();
        this.setState({
            crypto: res.data,
        });
    };

    toggle() {
        this.setState({
            modal: !this.state.modal,
        });
    }

    toggleUndo() {
        this.setState({
            undoModal: !this.state.undoModal,
        });
    }

    toggleCreate() {
        this.setState({
            createModal: !this.state.createModal,
        });
    }

    toggleUpdate() {
        this.setState({
            updateModal: !this.state.updateModal,
        });
    }

    toggleConfirmCryptoTransaction() {
        this.setState({
            confirmCryptoTransactionModal: !this.state.confirmCryptoTransactionModal,
        });
    }

    toggleCancel() {
        this.setState({
            cancelModal: !this.state.cancelModal,
        });
    }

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

    onCopy = () => {
        this.setState({ copied: true });
    };

    updateScreenSize = () => {
        this.setState({ isMobile: window.innerWidth < 768 });
    };

    getFee = async () => {
        const data = await fetchCryptoFee();
        this.setState({
            fee: data.data,
        });
    };

    handleClick = () => {
        this.setState(prevState => ({
            input: {
                ...prevState.input,
                isToggleOn: !prevState.input.isToggleOn,
            },
        }));
    };

    handleAmountChange = value => {
        let fee = 0;
        const feeItem = this.state.fee.find(item => value >= item.min && value <= item.max);
        if (feeItem) {
            fee = feeItem.feeDefault;
        }

        this.setState(prevState => ({
            input: {
                ...prevState.input,
                amount: value < 0 ? 0 : value,
                fee: fee,
            },
        }));
    };

    handleInputChange = e => {
        const { name, value } = e.target;
        this.setState(prevState => ({
            input: {
                ...prevState.input,
                [name]: value,
            },
        }));
    };

    handleUpdateChange = e => {
        const { name, value } = e.target;
        this.setState(prevState => ({
            update: {
                ...prevState.update,
                [name]: value,
            },
        }));
    };

    handleSubmit = async e => {
        try {
            e.preventDefault();
            this.setState({ loading: true });
            const res = await createCryptoTransaction(this.state.input);
            await this.props.getBoxByIdNoLoad(this.props.boxId);
            await this.setState({
                loading: false,
                input: {
                    amount: "",
                    cryptoId: this.props.cryptoTransactions[0]?.cryptoId._id || "",
                    bonus: 0,
                    fee: "",
                    messengerId: this.props.messengerId,
                    typeFee: "buyer",
                    typeBox: "facebook",
                },
            });
            this.toggleCreate();
            const { cryptoTransaction } = res;
            if (cryptoTransaction) {
                let amount = cryptoTransaction.amount;
                if (cryptoTransaction.typeFee === "seller") amount = cryptoTransaction.totalAmount;
                else if (cryptoTransaction.typeFee === "split") amount = cryptoTransaction.totalAmount - cryptoTransaction.fee / 2;
                this.setState({
                    updateCryptoTransaction: cryptoTransaction,
                    textCopy: `${cryptoTransaction.cryptoId.wallet}
-----------------------
💵 Số tiền: ${cryptoTransaction.amount / cryptoNum} USDT
💎 Phí: ${cryptoTransaction.fee / cryptoNum} USDT
📝 Mã check: ${cryptoTransaction.checkCode}
-----------------------
🎯 Check tại: https://check.tathanhan.com/${cryptoTransaction.checkCode}`,
                    buyerSender: cryptoTransaction.boxId.buyer,
                    sellerSender: cryptoTransaction.boxId.seller,
                    update: {
                        amount: String(amount / cryptoNum),
                        cryptoId: cryptoTransaction.cryptoId._id,
                        bonus: String(cryptoTransaction.bonus / cryptoNum),
                        fee: String(cryptoTransaction.fee / cryptoNum),
                        messengerId: cryptoTransaction.messengerId,
                        typeFee: cryptoTransaction.typeFee,
                        typeBox: "facebook",
                        isEncrypted: cryptoTransaction.boxId.isEncrypted,
                    },
                });
                this.toggleUpdate();
            }
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
            this.toggleCreate();
            this.setState({ loading: false });
        }
    };

    handleUndo = async () => {
        try {
            this.setState({ loading: true });
            await this.props.undoBox(this.props.boxId);
            await this.props.getBoxByIdNoLoad(this.props.boxId);
            this.toggleUndo();
            this.setState({ loading: false });
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
            this.toggleUndo();
            this.setState({ loading: false });
        }
    };

    handleCreateBill = async e => {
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
                if (res.buyerCryptoBill) window.location.href = `/crypto-bill/${res.buyerCryptoBill._id}`;
                else window.location.href = `/crypto-bill/${res.sellerCryptoBill._id}`;
            }
            this.setState({ loading: false });
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
            this.toggle();
            this.setState({ loading: false });
        }
    };

    handleConfirmCryptoTransaction = async () => {
        try {
            this.setState({ loading: true });
            await confirmCryptoTransaction(this.state.confirmCryptoTransaction._id);
            this.props.getBoxByIdNoLoad(this.props.boxId);
            this.toggleConfirmCryptoTransaction();
            this.setState({ loading: false });
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
            this.toggleConfirmCryptoTransaction();
            this.setState({ loading: false });
        }
    };

    handleUpdate = async e => {
        try {
            e.preventDefault();
            this.setState({ loading: true });
            const res = await updateCryptoTransaction(this.state.updateCryptoTransaction?._id, this.state.update);
            this.setState({
                updateCryptoTransaction: res.data,
                textCopy: `${res.data.cryptoId.wallet}
-----------------------
💵 Số tiền: ${res.data.amount / cryptoNum} USDT
💎 Phí: ${res.data.fee / cryptoNum} USDT
📝 Mã check: ${res.data.checkCode}
-----------------------
🎯 Check tại: https://check.tathanhan.com/${res.data.checkCode}`,
            });
            this.props.getBoxByIdNoLoad(this.props.boxId);
            this.setState({ loading: false });
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
            this.toggleUpdate();
            this.setState({ loading: false });
        }
    };

    handleDataChange = changes => {
        this.setState(prevState => ({
            update: {
                ...prevState.update,
                ...changes, // Gộp các thay đổi từ con vào state `update`
            },
        }));
    };

    handleCancel = async e => {
        try {
            this.setState({ loading: true });
            await cancelCryptoTransaction(this.state.cancelCryptoTransaction._id);
            this.props.getBoxByIdNoLoad(this.props.boxId);
            this.toggleCancel();
            this.setState({ loading: false });
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
            this.toggleCancel();
            this.setState({ loading: false });
        }
    };

    copyImageToClipboard = async () => {
        try {
            if (!this.state.updateCryptoTransaction) {
                this.setState({
                    alert: true,
                    errorMsg: "Vui lòng đợi ảnh tải xong",
                });
            } else {
                const response = await fetch(this.state.updateCryptoTransaction.linkQr);
                const blob = await response.blob();
                const data = [new ClipboardItem({ [blob.type]: blob })];

                await navigator.clipboard.write(data);
                this.setState({ imageCopied: true });
            }
        } catch (error) {
            console.error(error);
            this.setState({
                alert: true,
                errorMsg: "Lỗi khi sao chép hình ảnh",
            });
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

    removeVietnameseAccents = str => {
        return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    };

    handleSwitch = async () => {
        this.setState({ loading: true });
        await this.setState(prevState => ({
            buyer: prevState.seller,

            seller: prevState.buyer,
        }));
        this.setState({ loading: false });
    };

    render() {
        const { cryptoTransactions } = this.props;
        const input = this.state.input;
        const totalAmount = cryptoTransactions.reduce((sum, item) => {
            return sum + item.totalAmount;
        }, 0);

        const amount = cryptoTransactions.reduce((sum, item) => {
            return sum + item.amount;
        }, 0);

        const fee = cryptoTransactions.reduce((sum, item) => {
            return sum + item.fee;
        }, 0);

        const bonus = cryptoTransactions.reduce((sum, item) => {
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
                            <Button
                                color="info"
                                onClick={() => {
                                    this.toggleCreate();
                                    this.setState({ input: { ...this.state.input, content: cryptoTransactions[0].content } });
                                }}>
                                Tạo GDTG
                            </Button>
                            <Modal isOpen={this.state.createModal} toggle={this.toggleCreate} className="modal-xl" style={{ marginTop: "10rem" }}>
                                <ModalHeader toggle={this.toggleCreate}>Tạo GDTG</ModalHeader>
                                <ModalBody className="p-4" onKeyDown={e => e.key === "Enter" && !this.state.loading && this.handleSubmit(e)}>
                                    <Row className="mb-4">
                                        <Col md={3} xs={6}>
                                            <Label>
                                                Tạo <span className="fw-bold text-danger">GDTG</span>?
                                            </Label>
                                        </Col>
                                        <Col md={3} xs={6}></Col>
                                        <Col md={6} xs={12}>
                                            <Select
                                                value={
                                                    ["facebook"]
                                                        .map(platform => ({ value: platform, label: platform }))
                                                        .find(option => option.value === this.state.input.typeBox) || {
                                                        value: "facebook",
                                                        label: "facebook",
                                                    }
                                                }
                                                onChange={selected => {
                                                    this.setState({ input: { ...this.state.input, typeBox: selected.value } });
                                                }}
                                                options={["facebook"].map(platform => ({
                                                    value: platform,
                                                    label: platform,
                                                }))}
                                                placeholder="Chọn nền tảng"
                                            />
                                        </Col>
                                    </Row>

                                    <Row className="mb-4">
                                        <Col md={12} xs={12}>
                                            <Select
                                                value={
                                                    this.state.crypto
                                                        .map(c => ({
                                                            value: c._id,
                                                            label: c.platform,
                                                        }))
                                                        .find(option => option.value === this.state.input.cryptoId) || null
                                                }
                                                onChange={selected => {
                                                    this.setState({
                                                        input: {
                                                            ...this.state.input,
                                                            cryptoId: selected.value,
                                                        },
                                                    });
                                                }}
                                                options={this.state.crypto.map(c => ({
                                                    value: c._id,
                                                    label: c.platform,
                                                }))}
                                                placeholder="Chọn ví"
                                            />
                                        </Col>
                                    </Row>
                                    <Row className="mb-4">
                                        <Col md={4} xs={12} className={cx({ "pe-2": !this.state.isMobile, "mb-4": this.state.isMobile })}>
                                            <Label>Số tiền</Label>
                                            <Input
                                                type="text"
                                                name="amount"
                                                value={this.state.input.amount}
                                                onChange={e => {
                                                    const rawValue = e.target.value.replace(/,/g, "");

                                                    if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
                                                        this.handleAmountChange(rawValue);
                                                    }
                                                }}
                                            />
                                        </Col>
                                        <Col md={4} xs={12} className={cx({ "ps-2": !this.state.isMobile })}>
                                            <Label>Phí</Label>
                                            <Input
                                                type="text"
                                                name="fee"
                                                value={this.state.input.fee}
                                                onChange={e => {
                                                    const rawValue = e.target.value.replace(/,/g, "");

                                                    if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
                                                        const numericValue = parseFloat(rawValue) || 0;
                                                        const newValue = rawValue.endsWith(".") ? rawValue : numericValue < 0 ? 0 : numericValue;
                                                        this.setState(prevState => ({
                                                            input: {
                                                                ...prevState.input,
                                                                fee: newValue,
                                                            },
                                                        }));
                                                    }
                                                }}
                                            />
                                        </Col>
                                        <Col md={4} xs={12} className={cx({ "ps-2": !this.state.isMobile })}>
                                            <Label>Tiền tip</Label>
                                            <Input
                                                type="text"
                                                name="bonus"
                                                value={this.state.input.bonus}
                                                onChange={e => {
                                                    const rawValue = e.target.value.replace(/,/g, "");

                                                    if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
                                                        const numericValue = parseFloat(rawValue) || 0;
                                                        const newValue = rawValue.endsWith(".") ? rawValue : numericValue < 0 ? 0 : numericValue;
                                                        this.setState(prevState => ({
                                                            input: {
                                                                ...prevState.input,
                                                                bonus: newValue,
                                                            },
                                                        }));
                                                    }
                                                }}
                                            />
                                        </Col>
                                    </Row>
                                    <Row className="mb-4">
                                        <Col md={6} xs={12} className={cx("mb-4", { "pe-2": !this.state.isMobile })}>
                                            <Input
                                                type="text"
                                                name="messengerId"
                                                id="messengerId"
                                                placeholder="Messenger ID"
                                                value={input.messengerId}
                                                disabled
                                                onChange={e => {
                                                    const value = e.target.value;
                                                    if (/^\d*$/.test(value)) {
                                                        this.handleInputChange(e);
                                                    }
                                                }}
                                            />
                                        </Col>
                                        <Col md={6} xs={12} className={cx({ "ps-2": !this.state.isMobile })}>
                                            <Select
                                                value={
                                                    typeFee
                                                        .map(option => ({ value: option.value, label: option.name }))
                                                        .find(option => option.value === this.state.input.typeFee) || null
                                                }
                                                onChange={selected =>
                                                    this.setState(prevState => ({
                                                        input: { ...prevState.input, typeFee: selected?.value },
                                                    }))
                                                }
                                                options={typeFee.map(option => ({
                                                    value: option.value,
                                                    label: option.name,
                                                }))}
                                                placeholder="Chọn loại phí"
                                            />
                                        </Col>
                                    </Row>
                                </ModalBody>
                                <ModalFooter>
                                    <Button color="link" onClick={this.toggleCreate}>
                                        Hủy
                                    </Button>
                                    <Button color="primary" disabled={this.state.loading} onClick={this.handleSubmit}>
                                        {this.state.loading ? "Đang tạo..." : "Tạo"}
                                    </Button>{" "}
                                </ModalFooter>
                            </Modal>
                        </CardHeader>

                        <Table responsive hover striped bordered className="align-middle mb-0">
                            <thead>
                                <tr>
                                    <th className="text-center">Mã check</th>
                                    <th className="text-center">Thời gian</th>
                                    <th className="text-center">Sàn</th>
                                    <th className="text-center">Số tiền</th>
                                    <th className="text-center">Phí</th>
                                    <th className="text-center">Tổng tiền</th>
                                    <th className="text-center">Tiền tip</th>
                                    <th className="text-center">Nội dung</th>
                                    <th className="text-center">Trạng thái</th>
                                    <th className="text-center">Nhân viên</th>
                                    <th className="text-center">Box</th>
                                    <th className="text-center">#</th>
                                </tr>
                            </thead>
                            <tbody>
                                {cryptoTransactions.map(item => {
                                    let rowClass = "";
                                    switch (item.status) {
                                        case 1:
                                            rowClass = "fst-italic";
                                            break;
                                        case 2:
                                            rowClass = "text-success";
                                            break;
                                        case 3:
                                            rowClass = "al-text-decoration-line-through";
                                            break;
                                        case 6:
                                            rowClass = "fw-bold";
                                            break;
                                        default:
                                            rowClass = "";
                                    }
                                    return (
                                        <tr className={rowClass}>
                                            <td className="text-center text-muted">
                                                <div
                                                    style={{
                                                        display: "flex",
                                                        alignItems: "center",
                                                        justifyContent: "space-between",
                                                        width: "100%",
                                                    }}>
                                                    <FontAwesomeIcon icon={faCircle} color={item.boxId.buyer ? "#3ac47d" : "#d92550"} />
                                                    <p style={{ margin: 0, textAlign: "center", flex: 1 }}>{item.checkCode ? item.checkCode : ""}</p>
                                                    <FontAwesomeIcon icon={faCircle} color={item.boxId.seller ? "#3ac47d" : "#d92550"} />
                                                </div>
                                            </td>
                                            <td className="text-center">
                                                {item.created_at ? formatDate(item.created_at) : formatDate(item.createdAt)}
                                            </td>
                                            <td
                                                className="text-center"
                                                onClick={() => {
                                                    navigator.clipboard.writeText(item.cryptoId.wallet);
                                                }}>
                                                <p data-tooltip-id="my-tooltip" data-tooltip-content={item.cryptoId.wallet} className="m-0">
                                                    {item.cryptoId.platform}
                                                </p>
                                            </td>
                                            <td className="text-center">{item.amount / cryptoNum}</td>
                                            <td className="text-center">{item.fee / cryptoNum}</td>
                                            <td className="text-center">{item.totalAmount / cryptoNum}</td>
                                            <td className="text-center">{item.bonus / cryptoNum}</td>
                                            <td className="text-center ">
                                                <StatusBadge status={item.status} />
                                                {item.boxId.notes.length > 0 && (
                                                    <>
                                                        &nbsp;
                                                        <FontAwesomeIcon
                                                            color="#d92550"
                                                            data-tooltip-id="my-tooltip"
                                                            data-tooltip-content="Có ghi chú chưa hoàn thành"
                                                            icon={faExclamationTriangle}></FontAwesomeIcon>
                                                    </>
                                                )}
                                                {item.boxId.status === "lock" && (
                                                    <>
                                                        &nbsp;
                                                        <FontAwesomeIcon
                                                            color="#d92550"
                                                            data-tooltip-id="my-tooltip"
                                                            data-tooltip-content="Box bị khóa "
                                                            icon={faLock}></FontAwesomeIcon>
                                                    </>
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
                                                {(item.status === 6 || item.status === 8) && (
                                                    <>
                                                        <button
                                                            className="btn btn-sm btn-primary me-1 mb-1"
                                                            data-tooltip-id="my-tooltip"
                                                            data-tooltip-content="Tạo bill thanh khoản"
                                                            onClick={() => {
                                                                this.setState({
                                                                    boxAmount: this.props.totalAmount,
                                                                    buyerSender: item.boxId.buyer,
                                                                    sellerSender: item.boxId.seller,
                                                                    buyer: {
                                                                        ...this.state.buyer,
                                                                        content: `Refund GDTG ${item.boxId.messengerId}`,
                                                                    },
                                                                    seller: {
                                                                        ...this.state.seller,
                                                                        content: `Thanh khoan GDTG ${item.boxId.messengerId}`,
                                                                    },
                                                                });
                                                                this.toggle();
                                                            }}>
                                                            <FontAwesomeIcon icon={faPlus} color="#fff" size="3xs" />
                                                        </button>
                                                    </>
                                                )}
                                                {item.status === 1 && (
                                                    <>
                                                        <button
                                                            className="btn btn-sm btn-success me-1 mb-1"
                                                            data-tooltip-id="my-tooltip"
                                                            data-tooltip-content="Xác nhận giao dịch"
                                                            onClick={() => {
                                                                this.setState({ confirmCryptoTransaction: item });
                                                                this.toggleConfirmCryptoTransaction();
                                                            }}>
                                                            <FontAwesomeIcon icon={faCheck} color="#fff" size="3xs" />
                                                        </button>
                                                    </>
                                                )}

                                                {(item.status === 1 || item.status === 6) && (
                                                    <button
                                                        className="btn btn-sm btn-info me-1 mb-1"
                                                        data-tooltip-id="my-tooltip"
                                                        data-tooltip-content="Chỉnh sửa giao dịch"
                                                        onClick={() => {
                                                            let amount = item.amount;
                                                            if (item.typeFee === "seller") amount = item.totalAmount;
                                                            else if (item.typeFee === "split") amount = item.totalAmount - item.fee / 2;
                                                            this.setState({
                                                                updateCryptoTransaction: item,
                                                                textCopy: `${item.cryptoId.wallet}
-----------------------
💵 Số tiền: ${item.amount / cryptoNum} USDT
💎 Phí: ${item.fee / cryptoNum} USDT
📝 Mã check: ${item.checkCode}
-----------------------
🎯 Check tại: https://check.tathanhan.com/${item.checkCode}`,
                                                                buyerSender: item.boxId.buyer,
                                                                sellerSender: item.boxId.seller,
                                                                update: {
                                                                    amount: String(amount / cryptoNum),
                                                                    cryptoId: item.cryptoId._id,
                                                                    bonus: String(item.bonus / cryptoNum),
                                                                    fee: String(item.fee / cryptoNum),
                                                                    messengerId: item.messengerId,
                                                                    typeFee: item.typeFee,
                                                                    typeBox: "facebook",
                                                                    isEncrypted: item.boxId.isEncrypted,
                                                                },
                                                            });
                                                            this.toggleUpdate();
                                                        }}>
                                                        <FontAwesomeIcon icon={faPen} color="#fff" size="3xs" />
                                                    </button>
                                                )}

                                                {item.status === 1 && (
                                                    <>
                                                        <button
                                                            className="btn btn-sm btn-danger me-1 mb-1"
                                                            data-tooltip-id="my-tooltip"
                                                            data-tooltip-content="Hủy"
                                                            onClick={() => {
                                                                this.setState({ cancelCryptoTransaction: item });
                                                                this.toggleCancel();
                                                            }}>
                                                            <FontAwesomeIcon icon={faMinus} color="#fff" size="3xs" />
                                                        </button>
                                                    </>
                                                )}
                                                {item.status !== 1 &&
                                                    ((item.status !== 2 && item.status !== 8) || this.props.user?.is_admin === 1) && (
                                                        <>
                                                            <button
                                                                className="btn btn-sm btn-warning me-1 mb-1"
                                                                data-tooltip-id="my-tooltip"
                                                                data-tooltip-content="Hoàn tác"
                                                                onClick={() => {
                                                                    this.setState({ undoCryptoTransaction: item });
                                                                    this.toggleUndo();
                                                                }}>
                                                                <FontAwesomeIcon icon={faUndoAlt} color="#fff" size="3xs" />
                                                            </button>
                                                        </>
                                                    )}
                                            </td>
                                        </tr>
                                    );
                                })}
                                <tr className="fw-bold">
                                    <td></td>
                                    <td></td>
                                    <td></td>
                                    <td className="text-center">{amount / cryptoNum}</td>
                                    <td className="text-center">{fee / cryptoNum}</td>
                                    <td className="text-center">{totalAmount / cryptoNum}</td>
                                    <td className="text-center">{bonus / cryptoNum}</td>
                                    <td></td>
                                    <td></td>
                                    <td></td>
                                    <td></td>
                                    <td></td>
                                </tr>
                            </tbody>
                        </Table>

                        <CryptoTransactionModal
                            isOpen={this.state.undoModal}
                            toggle={this.toggleUndo}
                            title="Xác nhận hoàn tác box"
                            transaction={this.state.undoCryptoTransaction}
                            onConfirm={this.handleUndo}
                            actionButtonText="Xác nhận"
                            loading={this.state.loading}
                            loadingText="Đang xác nhận..."
                            className={this.props.className}
                        />

                        <ConfirmCryptoTransactionModal
                            isOpen={this.state.confirmCryptoTransactionModal}
                            toggle={this.toggleConfirmCryptoTransaction}
                            transaction={this.state.confirmCryptoTransaction}
                            boxAmount={this.state.boxAmount}
                            onConfirm={this.handleConfirmCryptoTransaction}
                            loading={this.state.loading}
                            className={this.props.className}
                        />

                        <CryptoTransactionModal
                            isOpen={this.state.cancelModal}
                            toggle={this.toggleCancel}
                            title="Xác nhận hủy giao dịch"
                            transaction={this.state.cancelCryptoTransaction}
                            onConfirm={this.handleCancel}
                            actionButtonText="Hủy giao dịch"
                            actionButtonColor="danger"
                            loading={this.state.loading}
                            loadingText="Đang hủy..."
                            className={this.props.className}
                        />

                        <UpdateTransactionModal
                            isOpen={this.state.updateModal}
                            toggle={this.toggleUpdate}
                            handleUpdate={this.handleUpdate}
                            onDataChange={this.handleDataChange}
                            onCopy={this.onCopy}
                            getFB={this.getFB}
                            loading={this.state.loading}
                            getLoading={this.state.loading}
                            isMobile={this.state.isMobile}
                            isCopied={this.state.copied}
                            updateData={this.state.update}
                            transactionData={this.state.updateCryptoTransaction}
                            feeStructure={this.state.fee}
                            textCopy={this.state.textCopy}
                            buyerSender={this.state.buyerSender}
                            sellerSender={this.state.sellerSender}
                        />
                        <CreateCryptoBillModal
                            isOpen={this.state.modal}
                            toggle={this.toggle}
                            loading={this.state.loading}
                            boxAmount={this.state.boxAmount}
                            tags={this.state.tags}
                            updateTagData={null}
                            onUpdateTagChange={this.handleUpdateTagChange}
                            isBuyerToggleOn={this.state.isBuyerToggleOn}
                            isSellerToggleOn={this.state.isSellerToggleOn}
                            onBuyerToggle={this.handleBuyerClick}
                            onSellerToggle={this.handleSellerClick}
                            buyerData={this.state.buyer}
                            sellerData={this.state.seller}
                            onPartyDataChange={this.handlePartyDataChange}
                            buyerSender={this.state.buyerSender}
                            sellerSender={this.state.sellerSender}
                            getLoading={this.state.loading}
                            onRefreshFb={() => {}}
                            buyerScam={this.state.buyerScam}
                            sellerScam={this.state.sellerScam}
                            onCreateBill={this.handleCreateBill}
                            onSwitch={this.handleSwitch}
                        />
                    </>
                )}
                <SweetAlert title={this.state.errorMsg} show={this.state.alert} type="error" onConfirm={() => this.setState({ alert: false })} />
                <ReactTooltip id="my-tooltip" place="bottom" />
            </Card>
        );
    }
}

const mapStateToProps = state => ({
    cryptoTransactions: state.cryptoBox.box ? state.cryptoBox.box.transactions : [],
    loading: false,
    boxId: state.cryptoBox.box ? state.cryptoBox.box._id : "",
    messengerId: state.cryptoBox.box ? state.cryptoBox.box.messengerId : "",
    totalAmount: state.cryptoBox.box ? state.cryptoBox.box.amount : 0,
    user: state.user.user,
});

const mapDispatchToProps = {
    getBoxById,
    getBoxByIdNoLoad,
    undoBox,
};

export default connect(mapStateToProps, mapDispatchToProps)(withRouter(CryptoTransactionsTable));
