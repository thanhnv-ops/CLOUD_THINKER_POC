import { Card, CardFooter, CardHeader, Col, Input, Row, Table } from "reactstrap";
import Select from "react-select";

import React, { Component } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFacebookMessenger } from "@fortawesome/free-brands-svg-icons";
import {
    findCryptoTransactionsByStatus,
    getCryptoTransactions,
    getCryptoTransactionsNoLoad,
    searchCryptoTransactions,
    searchCryptoTransactionsNoload,
    setFilters,
} from "../../../reducers/cryptoTransactionSlice";
import { connect } from "react-redux";

import { Combobox } from "react-widgets/cjs";
import Loader from "react-loaders";
import { faCheck, faCircle, faExclamationTriangle, faInfoCircle, faLock, faMinus, faPen, faPlus, faUndoAlt } from "@fortawesome/free-solid-svg-icons";
import {
    cancelCryptoTransaction,
    confirmCryptoTransaction,
    createCryptoTransaction,
    updateCryptoTransaction,
} from "../../../services/cryptoTransactionService";
import { undoBox } from "../../../reducers/cryptoBoxTransactionSlice";
import { SERVER_URL } from "../../../services/url";
import SweetAlert from "react-bootstrap-sweetalert";

import { Tooltip as ReactTooltip } from "react-tooltip";
import { getFBInfo } from "../../../services/boxService";

import { transformTags } from "../../Box";
import { fetchTags } from "../../../services/tagService";
import { findColorByValue } from "../../Tag/Tables";
import { checkUID } from "../../../services/getInfoService";
import StatusBadge from "../../Transactions/Tables/StatusBadge";
import { formatDate } from "../../Transactions/Tables/data";
import PaginationTable from "../../Transactions/Tables/PaginationTable";
import UpdateTransactionModal from "../../../components/Modals/UpdateCryptoTransactionModal";
import ConfirmCryptoTransactionModal from "../../../components/Modals/ConfirmCryptoTransactionModal";
import CryptoTransactionModal from "../../../components/Modals/CryptoTransactionModal";
import CreateCryptoBillModal from "../../../components/Modals/CreateCryptoBillModal";
import { createCryptoBill } from "../../../services/cryptoBillService";
import { cryptoNum } from "../../../utils/variables";
import { fetchCryptoFee } from "../../../services/cryptoFeeService";

export const customStyles = {
    multiValue: (styles, { data }) => ({
        ...styles,
        backgroundColor: data.color,
        color: "white",
        borderRadius: "3px",
    }),
    multiValueLabel: styles => ({
        ...styles,
        color: "white",
        zIndex: 13,
    }),
    option: (styles, { data, isFocused, isSelected }) => ({
        ...styles,
        color: data.color,
        cursor: "pointer",
    }),
};

const statusList = [
    { value: 0, name: "Tất cả" },
    { value: 1, name: "Chưa nhận" },
    { value: 2, name: "Thành công" },
    { value: 3, name: "Hủy" },
    { value: 6, name: "Đã nhận" },
    { value: 7, name: "Đang xử lý" },
    { value: 8, name: "Hoàn thành một phần" },
    { value: 4, name: "Có ghi chú chưa hoàn thành" },
    { value: 5, name: "Box bị khóa" },
];

class CryptoTransactionsTable extends Component {
    constructor(props, context) {
        super(props, context);
        this.state = {
            isMobile: window.innerWidth < 768,
            fee: [],
            show: false,
            modal: false,
            undoModal: false,
            undoCryptoTransaction: null,
            createModal: false,
            updateModal: false,
            cancelModal: false,
            confirmCryptoTransactionModal: false,
            confirmCryptoTransaction: null,
            updateCryptoTransaction: null,
            cancelCryptoTransaction: null,
            loading: false,
            getLoading: false,
            textCopy: "",
            copied: false,
            alert: false,
            search: "",
            errorMsg: "",
            isBuyerToggleOn: false,
            isSellerToggleOn: false,
            boxAmount: 0,
            boxId: "",
            buyerSender: null,
            sellerSender: null,
            status: "",
            buyerScam: false,
            sellerScam: false,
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
            tags: [],
            updateTag: {
                tags: [],
                sellerTags: [],
                buyerTags: [],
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
        this.props.getCryptoTransactions({});
        window.addEventListener("resize", this.updateScreenSize);
        this.getFee();
        this.getTags();
        document.addEventListener("keydown", this.handleKeyDown);
    }

    componentWillUnmount() {
        window.removeEventListener("resize", this.updateScreenSize);
        document.removeEventListener("keydown", this.handleKeyDown);
    }

    componentDidUpdate(prevProps, prevState) {
        if (prevProps.filters.page !== this.props.filters.page) {
            this.props.getCryptoTransactions(this.props.filters);
        }
        if (prevProps.filters.limit !== this.props.filters.limit) {
            this.props.getCryptoTransactions(this.props.filters);
        }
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

    // checkScamStk = async (stk, bankCode) => {
    //     try {
    //         const data = await checkStkScamService({ stk, bankCode });
    //         if (this.state.buyer.stk === stk && this.state.buyer.bankCode === bankCode) {
    //             if (data.status) {
    //                 this.setState({ buyerScam: true });
    //             } else {
    //                 this.setState({ buyerScam: false });
    //             }
    //         }
    //         if (this.state.seller.stk === stk && this.state.seller.bankCode === bankCode) {
    //             if (data.status) {
    //                 this.setState({ sellerScam: true });
    //             } else {
    //                 this.setState({ sellerScam: false });
    //             }
    //         }
    //     } catch (error) {
    //         console.log(error);
    //     }
    // };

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

    toggleCancel() {
        this.setState({
            cancelModal: !this.state.cancelModal,
        });
    }

    toggleConfirmCryptoTransaction() {
        this.setState({
            confirmCryptoTransactionModal: !this.state.confirmCryptoTransactionModal,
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

    handleConfirmCryptoTransaction = async () => {
        try {
            this.setState({ loading: true });
            const res = await confirmCryptoTransaction(this.state.confirmCryptoTransaction._id);
            if (res.status) {
                await this.props.getCryptoTransactionsNoLoad(this.props.filters);
            }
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
            this.setState({ loading: false });
            window.location.href = `/cryptoTransaction/${res.cryptoTransaction._id}`;
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
            this.toggleCreate();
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
            await this.props.getCryptoTransactionsNoLoad(this.props.filters);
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

    handleUndo = async () => {
        try {
            this.setState({ loading: true });
            await this.props.undoBox(this.state.undoCryptoTransaction?.boxId._id);
            await this.props.getCryptoTransactionsNoLoad(this.props.filters);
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

    handleCancel = async e => {
        try {
            this.setState({ loading: true });
            await cancelCryptoTransaction(this.state.cancelCryptoTransaction._id);
            await this.props.getCryptoTransactionsNoLoad(this.props.filters);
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

    handleSearch = async e => {
        try {
            if (this.state.search.startsWith("https")) {
                const data = await checkUID({ link: this.state.search });
                if (data.data.id) {
                    await this.setState({ search: data.data.id });
                }
            }
            await this.props.setFilters({
                ...this.props.filters,
                search: this.state.search,
                page: 1,
            });

            await this.props.getCryptoTransactions(this.props.filters);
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
                    isLocked: false,
                    search: "",
                    page: 1,
                });
            } else if (value === 4) {
                await this.props.setFilters({
                    ...this.props.filters,
                    status: [],
                    isLocked: false,
                    hasNotes: true,
                    page: 1,
                });
            } else if (value === 5) {
                await this.props.setFilters({
                    ...this.props.filters,
                    status: [],
                    hasNotes: false,
                    isLocked: true,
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

            await this.props.getCryptoTransactions(this.props.filters);
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
        }
    };

    handleCreateBill = async e => {
        try {
            e.preventDefault();
            this.setState({ loading: true });
            let data = {
                boxId: this.state.boxId,
                updateTag: this.state.updateTag,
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
            this.toggle();
            this.setState({ loading: false });
        }
    };

    getFB = async id => {
        try {
            this.setState({ getLoading: true });

            if (id) {
                const data = await getFBInfo(id);

                if (this.state.buyerSender.facebookId === data.data.facebookId) {
                    this.setState({ buyerSender: data.data });
                } else if (this.state.sellerSender.facebookId === data.data.facebookId) {
                    this.setState({ sellerSender: data.data });
                }
            }

            this.setState({ getLoading: false });
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
                getLoading: false,
            });
        }
    };

    handleSwitch = async () => {
        this.setState({ loading: true });
        await this.setState(prevState => ({
            buyer: {
                ...prevState.buyer,
                wallet: prevState.seller.wallet,
                amount: prevState.seller.amount,
                bonus: prevState.seller.bonus,
                currency: prevState.seller.currency,
            },
            seller: {
                ...prevState.seller,
                wallet: prevState.buyer.wallet,
                amount: prevState.buyer.amount,
                bonus: prevState.buyer.bonus,
                currency: prevState.buyer.currency,
            },
        }));
        this.setState({ loading: false });
    };

    handleSearchChange = async e => {
        this.setState({ search: e.target.value });
        try {
            const { value } = e.target;
            if (value.startsWith('https')) {
                const data = await checkUID({ link: value })
                if (data.data.id) {
                    this.setState({search: data.data.id});
                }
            }
        } catch (error) {
            console.log(error);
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

    handlePartyDataChange = (partyType, changes) => {
        this.setState(prevState => ({
            [partyType]: {
                ...prevState[partyType],
                ...changes,
            },
        }));
    };

    handleUpdateTagChange = value => {
        if (Array.isArray(value)) {
            this.setState(prevState => ({
                updateTag: { ...prevState.updateTag, tags: value },
            }));
        } else {
            this.setState({ updateTag: value });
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
        const { cryptoTransactions } = this.props;

        const totalAmount = cryptoTransactions.docs.reduce((sum, item) => {
            return sum + item.totalAmount;
        }, 0);

        const amount = cryptoTransactions.docs.reduce((sum, item) => {
            return sum + item.amount;
        }, 0);

        const fee = cryptoTransactions.docs.reduce((sum, item) => {
            return sum + item.fee;
        }, 0);

        const bonus = cryptoTransactions.docs.reduce((sum, item) => {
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
                            <a
                                href="/create-crypto-transaction"
                                className="btn btn-info me-1 al-min-width-max-content"
                                style={{ minWidth: "126px", textTransform: "none" }}
                                onClick={this.toggleCreate}>
                                Tạo GDTG crypto
                            </a>
                            <a
                                href="/transactions"
                                className="btn btn-primary me-1 al-min-width-max-content"
                                style={{ minWidth: "126px", textTransform: "none" }}
                                onClick={this.toggleCreate}>
                                Danh sách GDTG
                            </a>
                            <h3 className="text-center w-100">
                                Tổng số GD: <span className="text-danger fw-bold">{cryptoTransactions.totalDocs}</span>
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
                                    <th className="text-center">Mã check</th>
                                    <th className="text-center">Thời gian</th>
                                    <th className="text-center">Sàn</th>
                                    <th className="text-center">Số tiền</th>
                                    <th className="text-center">Phí</th>
                                    <th className="text-center">Tổng tiền</th>
                                    <th className="text-center">Tiền tip</th>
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
                                    <th className="text-center">Nhân viên</th>
                                    <th className="text-center">Box</th>
                                    <th className="text-center">#</th>
                                </tr>
                            </thead>
                            <tbody>
                                {cryptoTransactions.docs.map(item => {
                                    let rowClass = "";
                                    switch (item.status) {
                                        case 1:
                                            rowClass = "fst-italic"; // in nghiêng
                                            break;
                                        case 2:
                                            rowClass = "text-success"; // chữ màu xanh lá
                                            break;
                                        case 3:
                                            rowClass = "al-text-decoration-line-through"; // gạch ngang
                                            break;
                                        case 6:
                                            rowClass = "fw-bold"; // in đậm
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
                                                {item.boxId.notes?.length > 0 && (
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
                                                            data-tooltip-content="Box bị khóa"
                                                            icon={faLock}></FontAwesomeIcon>
                                                    </>
                                                )}
                                            </td>
                                            <td className="text-center">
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
                                            <td className="text-center">
                                                {(item.status === 6 || item.status === 8) && (
                                                    <>
                                                        <button
                                                            className="btn btn-sm btn-primary me-1 mb-1"
                                                            data-tooltip-id="my-tooltip"
                                                            data-tooltip-content="Tạo bill thanh khoản"
                                                            onClick={() => {
                                                                this.setState({
                                                                    boxAmount: item.boxId.amount,
                                                                    boxId: item.boxId._id,
                                                                    buyerSender: item.boxId.buyer,
                                                                    sellerSender: item.boxId.seller,
                                                                    updateTag: {
                                                                        tags: transformTags(item.boxId.tags),
                                                                        buyerTags: item.boxId.buyer ? transformTags(item.boxId.buyer.tags) : [],
                                                                        sellerTags: item.boxId.seller ? transformTags(item.boxId.seller.tags) : [],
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
                                                                this.setState({ confirmCryptoTransaction: item, boxAmount: item.boxId.amount });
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
                                                <a
                                                    href={`/crypto-box/${item.boxId._id}`}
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
                        <CardFooter className="d-block text-center">
                            <Row>
                                <Col md={11}>
                                    <PaginationTable
                                        totalPages={cryptoTransactions.totalPages}
                                        currentPage={cryptoTransactions.page}
                                        hasPrevPage={cryptoTransactions.hasPrevPage}
                                        hasNextPage={cryptoTransactions.hasNextPage}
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
                            getLoading={this.state.getLoading}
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
                            updateTagData={this.state.updateTag}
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
                            getLoading={this.state.getLoading}
                            onRefreshFb={this.getFB}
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
    cryptoTransactions: state.cryptoTransaction.cryptoTransactions,
    loading: state.cryptoTransaction.loading,
    filters: state.cryptoTransaction.filters,
    user: state.user.user,
});

const mapDispatchToProps = {
    getCryptoTransactions,
    getCryptoTransactionsNoLoad,
    setFilters,
    undoBox,
    searchCryptoTransactions,
    findCryptoTransactionsByStatus,
    searchCryptoTransactionsNoload,
};

export default connect(mapStateToProps, mapDispatchToProps)(CryptoTransactionsTable);
