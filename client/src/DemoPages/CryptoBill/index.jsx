import React, { Component, Fragment } from "react";

import { Button, Card, Col, Container, Input, InputGroup, Label, Modal, ModalBody, ModalFooter, ModalHeader } from "reactstrap";

import Row from "../Components/GuidedTours/Examples/Row";
import AppSidebar from "../../Layout/AppSidebar";
import AppHeader from "../../Layout/AppHeader";
import { connect } from "react-redux";
import { getBoxById } from "../../reducers/cryptoBoxTransactionSlice";
import { withRouter } from "../../utils/withRouter";
import { confirmCryptoBill, getCryptoBillById, switchCryptoBill } from "../../reducers/cryptoBillSlice";
import Loader from "react-loaders";
import { cancelCryptoBillService, updateCryptoBill } from "../../services/cryptoBillService";
import CopyToClipboard from "react-copy-to-clipboard";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCheck, faCopy, faMinus, faPen, faSpinner } from "@fortawesome/free-solid-svg-icons";
import cx from "classnames";
import Select from "react-select";
import SweetAlert from "react-bootstrap-sweetalert";
import { faFacebook } from "@fortawesome/free-brands-svg-icons";

import { library } from "@fortawesome/fontawesome-svg-core";
import { fab } from "@fortawesome/free-brands-svg-icons";

import { colorOptions, findColorByValue } from "../Tag/Tables";
import { fetchTags } from "../../services/tagService";
import CryptoBoxDetail from "../../components/Cards/CryptoBoxDetail";
import QRCode from "react-qr-code";
import { fetchCurrencies } from "../../services/currencyService";
import { cryptoNum } from "../../utils/variables";
import AvatarImage from "../../components/Image";

const DropdownIndicator = () => null;
const ClearIndicator = () => null;
const IndicatorSeparator = () => null;

library.add(fab, faSpinner);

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
    option: (styles, { data, isFocused, isSelected }) => ({
        ...styles,
        color: data.color,
        cursor: "pointer",
    }),
};

const transformTags = tags => {
    return tags.map(tag => {
        const matchedColor = colorOptions.find(option => option.value === tag.color)?.color || "#000000"; // Mặc định màu đen nếu không tìm thấy
        return {
            label: tag.name,
            value: tag._id,
            color: matchedColor,
        };
    });
};

class Box extends Component {
    constructor(props) {
        super(props);
        this.state = {
            loading: false,
            value: [],
            buyerModal: false,
            sellerModal: false,
            showBuyerQR: false,
            showSellerQR: false,
            confirmCryptoBillModal: false,
            cancelCryptoBillModal: false,
            confirmAllCryptoBillModal: false,
            cancelAllCryptoBillModal: false,
            confirmCryptoBill: null,
            cancelCryptoBill: null,
            isMobile: window.innerWidth < 526,
            isBuyerToggleOn: false,
            isSellerToggleOn: false,
            alert: false,
            errorMsg: "",
            note: "",
            buyerOpen: false,
            sellerOpen: false,
            tags: [],
            currencies: [],
            buyer: {
                _id: "",
                wallet: "",
                currency: "",
                amount: "",
                bonus: 0,
            },
            seller: {
                _id: "",
                wallet: "",
                currency: "",
                amount: "",
                bonus: 0,
            },
        };

        this.handleBuyerClick = this.handleBuyerClick.bind(this);
        this.handleSellerClick = this.handleSellerClick.bind(this);
        this.toggleConfirmCryptoBill = this.toggleConfirmCryptoBill.bind(this);
        this.toggleCancelCryptoBill = this.toggleCancelCryptoBill.bind(this);
        this.toggleAllCancelCryptoBill = this.toggleAllCancelCryptoBill.bind(this);
        this.toggleConfirmAllCryptoBill = this.toggleConfirmAllCryptoBill.bind(this);
        this.toggleBuyerOpen = this.toggleBuyerOpen.bind(this);
        this.toggleSellerOpen = this.toggleSellerOpen.bind(this);
    }

    componentDidMount() {
        const { id } = this.props.params;
        this.props.getCryptoBillById(id);
        this.getTags();
        this.getCurrencies();
        window.addEventListener("resize", this.updateScreenSize);
    }

    componentDidUpdate(prevProps) {
        if (prevProps.cryptoBill !== this.props.cryptoBill && this.props.cryptoBill?.boxId) {
            this.props.getBoxById(this.props.cryptoBill.boxId._id);
            if (this.props.cryptoBill.typeTransfer === "seller") {
                this.setState({
                    isSellerToggleOn: true,
                    seller: {
                        _id: this.props.cryptoBill._id,
                        wallet: this.props.cryptoBill.wallet,
                        currency: this.props.cryptoBill.currency,
                        amount: this.props.cryptoBill.amount / cryptoNum,
                        bonus: this.props.cryptoBill.bonus / cryptoNum,
                    },
                });
                if (this.props.cryptoBill.cryptoBillId) {
                    this.setState({
                        isBuyerToggleOn: true,
                        buyer: {
                            _id: this.props.cryptoBill.cryptoBillId._id,
                            wallet: this.props.cryptoBill.cryptoBillId.wallet,
                            currency: this.props.cryptoBill.cryptoBillId.currency,
                            amount: this.props.cryptoBill.cryptoBillId.amount / cryptoNum,
                            bonus: this.props.cryptoBill.cryptoBillId.bonus / cryptoNum,
                        },
                    });
                }
            } else {
                this.setState({
                    isBuyerToggleOn: true,
                    buyer: {
                        _id: this.props.cryptoBill._id,
                        wallet: this.props.cryptoBill.wallet,
                        currency: this.props.cryptoBill.currency,
                        amount: this.props.cryptoBill.amount / cryptoNum,
                        bonus: this.props.cryptoBill.bonus / cryptoNum,
                    },
                });
                if (this.props.cryptoBill.cryptoBillId) {
                    this.setState({
                        isSellerToggleOn: true,
                        seller: {
                            _id: this.props.cryptoBill.cryptoBillId._id,
                            wallet: this.props.cryptoBill.cryptoBillId.wallet,
                            currency: this.props.cryptoBill.cryptoBillId.currency,
                            amount: this.props.cryptoBill.cryptoBillId.amount / cryptoNum,
                            bonus: this.props.cryptoBill.cryptoBillId.bonus / cryptoNum,
                        },
                    });
                }
            }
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

    getCurrencies = async () => {
        const res = await fetchCurrencies();
        this.setState({ currencies: res.data });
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

    toggle = () => {
        this.setState(prevState => ({
            modal: !prevState.modal,
        }));
    };

    toggleBuyer = () => {
        this.setState(prevState => ({
            buyerModal: !prevState.buyerModal,
        }));
    };

    toggleSeller = () => {
        this.setState(prevState => ({
            sellerModal: !prevState.sellerModal,
        }));
    };

    toggleBuyerOpen() {
        this.setState({
            buyerOpen: !this.state.buyerOpen,
        });
    }

    toggleSellerOpen() {
        this.setState({
            sellerOpen: !this.state.sellerOpen,
        });
    }

    componentWillUnmount() {
        window.removeEventListener("resize", this.updateScreenSize);
    }

    updateScreenSize = () => {
        this.setState({ isMobile: window.innerWidth < 526 });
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

    toggleAllCancelCryptoBill = () => {
        this.setState(
            prevState => ({
                cancelAllCryptoBillModal: !prevState.cancelAllCryptoBillModal,
            }),
            () => {
                if (this.state.cancelAllCryptoBillModal) {
                    document.addEventListener("keydown", this.handleKeyDown);
                } else {
                    document.removeEventListener("keydown", this.handleKeyDown);
                }
            }
        );
    };

    toggleQR = side => {
        if (side === "buyer") {
            this.setState({ showBuyerQR: !this.state.showBuyerQR, showSellerQR: false });
        } else {
            this.setState({ showSellerQR: !this.state.showSellerQR, showBuyerQR: false });
        }
    };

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

    toggleConfirmAllCryptoBill = () => {
        this.setState(
            prevState => ({
                confirmAllCryptoBillModal: !prevState.confirmAllCryptoBillModal,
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

    handleCancelCryptoBill = async () => {
        try {
            this.setState({ loading: true });
            await cancelCryptoBillService(this.state.cancelCryptoBill?._id);
            this.props.getCryptoBillById(this.props.cryptoBill._id);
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

    handleKeyDown = e => {
        if (e.key === "Enter" && !this.state.loading && this.state.confirmCryptoBillModal) {
            this.handleConfirmCryptoBill();
        } else if (e.key === "Enter" && !this.state.loading && this.state.cancelCryptoBillModal) {
            this.handleCancelCryptoBill();
        } else if (e.key === "Enter" && !this.state.loading && this.state.confirmAllCryptoBillModal) {
            this.handleConfirmAllCryptoBill();
        } else if (e.key === "Enter" && !this.state.loading && this.state.cancelAllCryptoBillModal) {
            this.handleCancelAllCryptoBill();
        }
    };

    handleSwitch = async () => {
        await this.props.switchCryptoBill(this.props.cryptoBill._id);
        this.props.getCryptoBillById(this.props.cryptoBill._id);
    };

    handleConfirmCryptoBill = async () => {
        this.setState({ loading: true });
        await this.props.confirmCryptoBill(this.state.confirmCryptoBill._id);
        this.props.getCryptoBillById(this.props.cryptoBill._id);
        this.toggleConfirmCryptoBill();
        this.setState({ loading: false });
    };

    handleConfirmAllCryptoBill = async () => {
        this.setState({ loading: true });
        if (this.props.cryptoBill?.status === 1) await this.props.confirmCryptoBill(this.props.cryptoBill._id);
        if (this.props.cryptoBill?.cryptoBillId && this.props.cryptoBill?.cryptoBillId?.status === 1)
            await this.props.confirmCryptoBill(this.props.cryptoBill.cryptoBillId._id);
        this.props.getCryptoBillById(this.props.cryptoBill._id);
        this.toggleConfirmAllCryptoBill();
        this.setState({ loading: false });
    };

    handleCancelAllCryptoBill = async () => {
        try {
            this.setState({ loading: true });
            if (this.props.cryptoBill?.status === 1) await cancelCryptoBillService(this.props.cryptoBill?._id);
            if (this.props.cryptoBill?.cryptoBillId && this.props.cryptoBill?.cryptoBillId?.status === 1)
                await cancelCryptoBillService(this.props.cryptoBill?.cryptoBillId._id);
            this.props.getCryptoBillById(this.props.cryptoBill._id);
            this.toggleAllCancelCryptoBill();
            this.setState({ loading: false });
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
            this.toggleAllCancelCryptoBill();
            this.setState({ loading: false });
        }
    };

    handleUpdateCryptoBill = async e => {
        try {
            e.preventDefault();
            this.setState({ loading: true });
            let data = {
                buyer: null,
                seller: null,
            };

            let id = "";

            if (this.state.isBuyerToggleOn) {
                data.buyer = this.state.buyer;
                if (this.state.buyer._id) {
                    id = this.state.buyer._id;
                }
            }
            if (this.state.isSellerToggleOn) {
                data.seller = this.state.seller;

                if (this.state.seller._id) {
                    id = this.state.seller._id;
                }
            }

            if (id) {
                await updateCryptoBill(id, data);
            }

            this.props.getCryptoBillById(this.props.cryptoBill._id);
            this.toggle();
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

    render() {
        const cryptoBill = this.props.cryptoBill || {
            _id: "",
            stk: "",
            content: "",
            amount: "",
            bonus: "",
            typeTransfer: "",
            boxId: null,
            linkQr: "",
            status: "",
            staffId: "",
            cryptoBillId: null,
        };
        const { showBuyerQR, showSellerQR } = this.state;
        const { buyer, seller, isBuyerToggleOn, isSellerToggleOn } = this.state;
        return (
            <Fragment>
                <AppHeader />
                <div className="app-main">
                    <AppSidebar />
                    <div className="app-main__outer">
                        <div className="app-main__inner" style={this.state.isMobile ? { padding: 0 } : {}}>
                            {this.props.loading ? (
                                <div className="loader-wrapper d-flex justify-content-center align-items-center w-100 mt-5">
                                    <Loader type="ball-spin-fade-loader" />
                                </div>
                            ) : (
                                <>
                                    <CryptoBoxDetail isMobile={this.state.isMobile} />
                                    <Container fluid>
                                        <Row>
                                            <Col md={6} xs={12} className={cx({ "pe-2": !this.state.isMobile })}>
                                                <Card className="main-card mb-3">
                                                    <div className="btn btn-primary">Bên mua</div>

                                                    {cryptoBill.typeTransfer === "buyer" && (
                                                        <>
                                                            <QRCode
                                                                value={`${cryptoBill.wallet}|${cryptoBill.amount / cryptoNum}`}
                                                                size={256}
                                                                level="H"
                                                                style={{
                                                                    width: "100%",
                                                                    height: "100%",
                                                                    padding: "6em",
                                                                    backgroundColor: "#fff",
                                                                    borderRadius: "16px",
                                                                    cursor: "pointer",
                                                                    filter: cryptoBill.status !== 1 || !showBuyerQR ? "blur(10px)" : "none",
                                                                    transition: "filter 0.3s ease, transform 0.2s ease",
                                                                }}
                                                                onClick={() => this.toggleQR("buyer")}
                                                            />
                                                            <div style={{ fontWeight: "bold", textAlign: "center" }}>
                                                                Loại tiền: {cryptoBill.currency} <br />
                                                                Ví: {cryptoBill.wallet} <br />
                                                                Số tiền: {cryptoBill.amount / cryptoNum} USDT
                                                            </div>

                                                            {cryptoBill.status === 1 && (
                                                                <>
                                                                    <div className="d-flex justify-content-center gap-2 p-3">
                                                                        <Button
                                                                            color="success"
                                                                            title="Xác nhận cryptoBill thanh khoản"
                                                                            onClick={() => {
                                                                                this.setState({ confirmCryptoBill: cryptoBill });
                                                                                this.toggleConfirmCryptoBill();
                                                                            }}>
                                                                            <FontAwesomeIcon icon={faCheck}></FontAwesomeIcon>
                                                                        </Button>
                                                                        <Button
                                                                            color="info"
                                                                            title="Chỉnh sửa cryptoBill thanh khoản"
                                                                            onClick={this.toggle}>
                                                                            <FontAwesomeIcon icon={faPen}></FontAwesomeIcon>
                                                                        </Button>
                                                                        <Button
                                                                            color="danger"
                                                                            title="Hủy cryptoBill thanh khoản"
                                                                            onClick={() => {
                                                                                this.setState({ cancelCryptoBill: cryptoBill });
                                                                                this.toggleCancelCryptoBill();
                                                                            }}>
                                                                            <FontAwesomeIcon icon={faMinus}></FontAwesomeIcon>
                                                                        </Button>
                                                                    </div>
                                                                </>
                                                            )}
                                                            {cryptoBill.status === 2 && (
                                                                <div className="d-flex justify-content-center gap-3 p-4">
                                                                    <span className="badge bg-success">Thành công</span>
                                                                </div>
                                                            )}
                                                            {cryptoBill.status === 3 && (
                                                                <div className="d-flex justify-content-center gap-3 p-4">
                                                                    <span className="badge bg-danger">Huỷ</span>
                                                                </div>
                                                            )}
                                                        </>
                                                    )}

                                                    {cryptoBill.cryptoBillId && cryptoBill.cryptoBillId.typeTransfer === "buyer" && (
                                                        <>
                                                            <QRCode
                                                                value={`${cryptoBill.cryptoBillId?.wallet}|${
                                                                    cryptoBill.cryptoBillId?.amount / cryptoNum
                                                                }`}
                                                                size={256}
                                                                level="H"
                                                                style={{
                                                                    width: "100%",
                                                                    height: "100%",
                                                                    padding: "6em",
                                                                    backgroundColor: "#fff",
                                                                    borderRadius: "16px",
                                                                    cursor: "pointer",
                                                                    filter:
                                                                        cryptoBill.cryptoBillId?.status !== 1 || !showBuyerQR ? "blur(10px)" : "none",
                                                                    transition: "filter 0.3s ease, transform 0.2s ease",
                                                                }}
                                                                onClick={() => this.toggleQR("buyer")}
                                                            />
                                                            <div style={{ fontWeight: "bold", textAlign: "center" }}>
                                                                Loại tiền: {cryptoBill.cryptoBillId.currency} <br />
                                                                Ví: {cryptoBill.cryptoBillId.wallet} <br />
                                                                Số tiền: {cryptoBill.cryptoBillId.amount / cryptoNum} USDT
                                                            </div>

                                                            {cryptoBill.cryptoBillId.status === 1 && (
                                                                <>
                                                                    <div className="d-flex justify-content-center gap-2 p-3">
                                                                        <Button
                                                                            color="success"
                                                                            title="Xác nhận cryptoBill thanh khoản"
                                                                            onClick={() => {
                                                                                this.setState({ confirmCryptoBill: cryptoBill.cryptoBillId });
                                                                                this.toggleConfirmCryptoBill();
                                                                            }}>
                                                                            <FontAwesomeIcon icon={faCheck}></FontAwesomeIcon>
                                                                        </Button>
                                                                        <Button
                                                                            color="info"
                                                                            title="Chỉnh sửa cryptoBill thanh khoản"
                                                                            onClick={this.toggle}>
                                                                            <FontAwesomeIcon icon={faPen}></FontAwesomeIcon>
                                                                        </Button>
                                                                        <Button
                                                                            color="danger"
                                                                            title="Hủy cryptoBill thanh khoản"
                                                                            onClick={() => {
                                                                                this.setState({ cancelCryptoBill: cryptoBill.cryptoBillId });
                                                                                this.toggleCancelCryptoBill();
                                                                            }}>
                                                                            <FontAwesomeIcon icon={faMinus}></FontAwesomeIcon>
                                                                        </Button>
                                                                    </div>
                                                                </>
                                                            )}
                                                            {cryptoBill.cryptoBillId.status === 2 && (
                                                                <div className="d-flex justify-content-center gap-3 p-4">
                                                                    <span className="badge bg-success">Thành công</span>
                                                                </div>
                                                            )}
                                                            {cryptoBill.cryptoBillId.status === 3 && (
                                                                <div className="d-flex justify-content-center gap-3 p-4">
                                                                    <span className="badge bg-danger">Huỷ</span>
                                                                </div>
                                                            )}
                                                        </>
                                                    )}
                                                </Card>
                                            </Col>
                                            <Col md={6} xs={12} className={cx({ "ps-2": !this.state.isMobile })}>
                                                <Card className="main-card mb-3">
                                                    <div className="btn btn-primary">Bên bán</div>

                                                    {cryptoBill.typeTransfer === "seller" && (
                                                        <>
                                                            <QRCode
                                                                value={`${cryptoBill.wallet}|${cryptoBill.amount / cryptoNum}`}
                                                                size={256}
                                                                level="H"
                                                                style={{
                                                                    width: "100%",
                                                                    height: "100%",
                                                                    padding: "6em",
                                                                    backgroundColor: "#fff",
                                                                    borderRadius: "16px",
                                                                    cursor: "pointer",
                                                                    filter: cryptoBill.status !== 1 || !showSellerQR ? "blur(10px)" : "none",
                                                                    transition: "filter 0.3s ease, transform 0.2s ease",
                                                                }}
                                                                onClick={() => this.toggleQR("seller")}
                                                            />

                                                            <div style={{ fontWeight: "bold", textAlign: "center" }}>
                                                                Loại tiền: {cryptoBill.currency} <br />
                                                                Ví: {cryptoBill.wallet} <br />
                                                                Số tiền: {cryptoBill.amount / cryptoNum} USDT
                                                            </div>

                                                            {cryptoBill.status === 1 && (
                                                                <>
                                                                    <div className="d-flex justify-content-center gap-2 p-3">
                                                                        <Button
                                                                            color="success"
                                                                            title="Xác nhận cryptoBill thanh khoản"
                                                                            onClick={() => {
                                                                                this.setState({ confirmCryptoBill: cryptoBill });
                                                                                this.toggleConfirmCryptoBill();
                                                                            }}>
                                                                            <FontAwesomeIcon icon={faCheck}></FontAwesomeIcon>
                                                                        </Button>
                                                                        <Button
                                                                            color="info"
                                                                            title="Chỉnh sửa cryptoBill thanh khoản"
                                                                            onClick={this.toggle}>
                                                                            <FontAwesomeIcon icon={faPen}></FontAwesomeIcon>
                                                                        </Button>
                                                                        <Button
                                                                            color="danger"
                                                                            title="Hủy cryptoBill thanh khoản"
                                                                            onClick={() => {
                                                                                this.setState({ cancelCryptoBill: cryptoBill });
                                                                                this.toggleCancelCryptoBill();
                                                                            }}>
                                                                            <FontAwesomeIcon icon={faMinus}></FontAwesomeIcon>
                                                                        </Button>
                                                                    </div>
                                                                </>
                                                            )}
                                                            {cryptoBill.status === 2 && (
                                                                <div className="d-flex justify-content-center gap-3 p-4">
                                                                    <span className="badge bg-success">Thành công</span>
                                                                </div>
                                                            )}
                                                            {cryptoBill.status === 3 && (
                                                                <div className="d-flex justify-content-center gap-3 p-4">
                                                                    <span className="badge bg-danger">Huỷ</span>
                                                                </div>
                                                            )}
                                                        </>
                                                    )}
                                                    {cryptoBill.cryptoBillId && cryptoBill.cryptoBillId.typeTransfer === "seller" && (
                                                        <>
                                                            <QRCode
                                                                value={`${cryptoBill.cryptoBillId?.wallet}|${
                                                                    cryptoBill.cryptoBillId?.amount / cryptoNum
                                                                }`}
                                                                size={256}
                                                                level="H"
                                                                style={{
                                                                    width: "100%",
                                                                    height: "100%",
                                                                    padding: "6em",
                                                                    backgroundColor: "#fff",
                                                                    borderRadius: "16px",
                                                                    cursor: "pointer",
                                                                    filter:
                                                                        cryptoBill.cryptoBillId?.status !== 1 || !showSellerQR
                                                                            ? "blur(10px)"
                                                                            : "none",
                                                                    transition: "filter 0.3s ease, transform 0.2s ease",
                                                                }}
                                                                onClick={() => this.toggleQR("seller")}
                                                            />

                                                            <div style={{ fontWeight: "bold", textAlign: "center" }}>
                                                                Loại tiền: {cryptoBill.cryptoBillId.currency} <br />
                                                                Ví: {cryptoBill.cryptoBillId.wallet} <br />
                                                                Số tiền: {cryptoBill.cryptoBillId.amount / cryptoNum} USDT
                                                            </div>

                                                            {cryptoBill.cryptoBillId.status === 1 && (
                                                                <>
                                                                    <div className="d-flex justify-content-center gap-2 p-3">
                                                                        <Button
                                                                            color="success"
                                                                            title="Xác nhận cryptoBill thanh khoản"
                                                                            onClick={() => {
                                                                                this.setState({ confirmCryptoBill: cryptoBill.cryptoBillId });
                                                                                this.toggleConfirmCryptoBill();
                                                                            }}>
                                                                            <FontAwesomeIcon icon={faCheck}></FontAwesomeIcon>
                                                                        </Button>
                                                                        <Button
                                                                            color="info"
                                                                            title="Chỉnh sửa cryptoBill thanh khoản"
                                                                            onClick={this.toggle}>
                                                                            <FontAwesomeIcon icon={faPen}></FontAwesomeIcon>
                                                                        </Button>
                                                                        <Button
                                                                            color="danger"
                                                                            title="Hủy cryptoBill thanh khoản"
                                                                            onClick={() => {
                                                                                this.setState({ cancelCryptoBill: cryptoBill.cryptoBillId });
                                                                                this.toggleCancelCryptoBill();
                                                                            }}>
                                                                            <FontAwesomeIcon icon={faMinus}></FontAwesomeIcon>
                                                                        </Button>
                                                                    </div>
                                                                </>
                                                            )}
                                                            {cryptoBill.cryptoBillId.status === 2 && (
                                                                <div className="d-flex justify-content-center gap-3 p-4">
                                                                    <span className="badge bg-success">Thành công</span>
                                                                </div>
                                                            )}
                                                            {cryptoBill.cryptoBillId.status === 3 && (
                                                                <div className="d-flex justify-content-center gap-3 p-4">
                                                                    <span className="badge bg-danger">Huỷ</span>
                                                                </div>
                                                            )}
                                                        </>
                                                    )}
                                                </Card>
                                            </Col>
                                        </Row>
                                    </Container>

                                    <Container fluid>
                                        <Card className="p-3">
                                            {(cryptoBill.status === 1 || (cryptoBill.cryptoBillId && cryptoBill.cryptoBillId.status === 1)) && (
                                                <div className="d-flex justify-content-center gap-2 mb-2">
                                                    <Button color="info" style={{ width: 150 }} onClick={this.handleSwitch}>
                                                        Đảo cryptoBill
                                                    </Button>
                                                </div>
                                            )}
                                            {cryptoBill.cryptoBillId && (cryptoBill.status === 1 || cryptoBill.cryptoBillId.status === 1) && (
                                                <div className="d-flex justify-content-center gap-2 mb-2">
                                                    <Button color="success" style={{ width: 150 }} onClick={this.toggleConfirmAllCryptoBill}>
                                                        Xác nhận tất cả
                                                    </Button>
                                                    <Button color="danger" style={{ width: 150 }} onClick={this.toggleAllCancelCryptoBill}>
                                                        Hủy tất cả
                                                    </Button>
                                                </div>
                                            )}

                                            <div className="d-flex justify-content-center gap-2">
                                                <a
                                                    href={`/crypto-box/${cryptoBill.boxId?._id || ""}`}
                                                    className="btn btn-secondary"
                                                    style={{ width: 150 }}>
                                                    Quay lại box
                                                </a>
                                                <a href="/crypto-bills" className="btn btn-secondary" style={{ width: 150 }}>
                                                    Quay lại quản lý bill
                                                </a>
                                            </div>
                                        </Card>
                                    </Container>
                                </>
                            )}
                        </div>
                    </div>
                </div>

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
                <Modal isOpen={this.state.confirmAllCryptoBillModal} toggle={this.toggleConfirmAllCryptoBill} className={this.props.className}>
                    <ModalHeader toggle={this.toggleConfirmAllCryptoBill}>
                        <span style={{ fontWeight: "bold" }}>Xác nhận cả 2 cryptoBill</span>
                    </ModalHeader>
                    <ModalBody>
                        Loại tiền: {this.props.cryptoBill?.currency} <br />
                        Ví: {this.props.cryptoBill?.wallet} <br />
                        Số tiền: <span className="fw-bold text-danger">{this.props.cryptoBill?.amount / cryptoNum} USDT</span>
                        <br />
                        Cho: {this.props.cryptoBill?.typeTransfer === "buyer" ? "Người mua" : "Người bán"}
                        <br />
                        và
                        <br />
                        Loại tiền: {this.props.cryptoBill?.cryptoBillId?.currency} <br />
                        Ví: {this.props.cryptoBill?.cryptoBillId?.wallet} <br />
                        Số tiền: <span className="fw-bold text-danger">{this.props.cryptoBill?.cryptoBillId?.amount / cryptoNum} USDT</span>
                        <br />
                        Cho: {this.props.cryptoBill?.cryptoBillId?.typeTransfer === "buyer" ? "Người mua" : "Người bán"}
                        <br />
                    </ModalBody>

                    <ModalFooter>
                        <Button color="link" onClick={this.toggleConfirmAllCryptoBill}>
                            Cancel
                        </Button>
                        <Button color="primary" onClick={this.handleConfirmAllCryptoBill} disabled={this.state.loading}>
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

                <Modal isOpen={this.state.cancelAllCryptoBillModal} toggle={this.toggleAllCancelCryptoBill} className={this.props.className}>
                    <ModalHeader toggle={this.toggleAllCancelCryptoBill}>
                        <span style={{ fontWeight: "bold" }}>Huỷ cryptoBill</span>
                    </ModalHeader>
                    <ModalBody>
                        Loại tiền: {this.props.cryptoBill?.currency} <br />
                        Ví: {this.props.cryptoBill?.bankCode} <br />
                        Số tiền: <span className="fw-bold text-danger">{this.props.cryptoBill?.amount / cryptoNum} USDT</span>
                        <br />
                        Cho: {this.props.cryptoBill?.typeTransfer === "buyer" ? "Người mua" : "Người bán"}
                        <br />
                        và
                        <br />
                        Loại tiền: {this.props.cryptoBill?.cryptoBillId?.currency} <br />
                        Ví: {this.props.cryptoBill?.cryptoBillId?.wallet} <br />
                        Số tiền: <span className="fw-bold text-danger">{this.props.cryptoBill?.cryptoBillId?.amount / cryptoNum} USDT</span>
                        <br />
                        Cho: {this.props.cryptoBill?.cryptoBillId?.typeTransfer === "buyer" ? "Người mua" : "Người bán"}
                        <br />
                    </ModalBody>

                    <ModalFooter>
                        <Button color="link" onClick={this.toggleAllCancelCryptoBill}>
                            Cancel
                        </Button>
                        <Button color="primary" onClick={this.handleCancelAllCryptoBill} disabled={this.state.loading}>
                            {this.state.loading ? "Đang hủy..." : "Xác nhận hủy"}
                        </Button>{" "}
                    </ModalFooter>
                </Modal>

                <Modal isOpen={this.state.modal} toggle={this.toggle} className="modal-xl" style={{ marginTop: "10rem" }}>
                    <ModalHeader toggle={this.toggle}>Chỉnh sửa cryptoBill thanh khoản</ModalHeader>
                    <ModalBody className="p-4" onKeyDown={e => e.key === "Enter" && !this.state.loading && this.handleUpdateCryptoBill(e)}>
                        <Row>
                            <div className="card-border mb-3 card card-body border-primary">
                                <h5>
                                    Số tiền thanh khoản còn lại:&nbsp;
                                    <span class="fw-bold text-danger">
                                        <span>{this.props.totalAmount} USDT</span>
                                    </span>
                                    <CopyToClipboard text={this.props.totalAmount}>
                                        <button type="button" class="btn btn-success ms-1">
                                            <FontAwesomeIcon icon={faCopy}></FontAwesomeIcon>
                                        </button>
                                    </CopyToClipboard>
                                </h5>
                            </div>
                        </Row>
                        <Row>
                            <Col lg={6} xs={12} sm={12} className="pe-2">
                                <Row className="mb-3">
                                    <Col md={4}>
                                        <Label>
                                            Tạo cho <span className="fw-bold text-danger">BÊN MUA</span>?
                                        </Label>
                                    </Col>
                                    <Col md={8}>
                                        <div
                                            className="switch has-switch me-2"
                                            data-on-label="ON"
                                            data-off-label="OFF"
                                            onClick={this.handleBuyerClick}>
                                            <div
                                                className={cx("switch-animate", {
                                                    "switch-on": isBuyerToggleOn,
                                                    "switch-off": !isBuyerToggleOn,
                                                })}>
                                                <input type="checkbox" />
                                                <span className="switch-left bg-info">ON</span>
                                                <label>&nbsp;</label>
                                                <span className="switch-right bg-info">OFF</span>
                                            </div>
                                        </div>
                                    </Col>
                                </Row>
                                <Row className="mb-2">
                                    <Col md={4}>
                                        <Label>Khách mua</Label>
                                    </Col>
                                    <Col md={4} xs={4} className="pe-1">
                                        <InputGroup>
                                            <div className="input-group-text" style={{ padding: "0.1rem 0.2rem" }}>
                                                <AvatarImage
                                                    src={
                                                        this.props.buyer && this.props.buyer.avatar
                                                            ? this.props.buyer.avatar
                                                            : "https://mayman.tathanhan.vn/images/avatars/null_avatar.png"
                                                    }
                                                    name={this.props.buyer?.nameCustomer}
                                                    facebookId={this.props.buyer?.facebookId}
                                                    size={29}
                                                />
                                            </div>
                                            <Input type="text" name="buyerName" id="buyerName" value={this.props.buyer?.nameCustomer} disabled />
                                        </InputGroup>
                                    </Col>
                                    <Col md={4} xs={4} className="ps-1">
                                        <InputGroup>
                                            <Input
                                                type="text"
                                                name="buyerId"
                                                id="buyerId"
                                                value={this.props.buyer?.facebookId}
                                                disabled
                                                autoComplete="off"
                                            />
                                            <div className="input-group-text">
                                                <a href={`https://www.facebook.com/${this.props.buyer?.facebookId}`} rel="noreferrer" target="_blank">
                                                    <FontAwesomeIcon icon={faFacebook} size="lg" />
                                                </a>
                                            </div>
                                        </InputGroup>
                                    </Col>
                                </Row>
                                <Row className="mb-3">
                                    <Col md={4}></Col>
                                    <Col md={8}>
                                        <Select
                                            isMulti
                                            styles={customStyles}
                                            value={transformTags(this.props.buyer?.tags || [])}
                                            placeholder="Tags ..."
                                            components={{ DropdownIndicator, ClearIndicator, IndicatorSeparator }}
                                            isDisabled
                                        />
                                    </Col>
                                </Row>
                                <Row className="mb-3">
                                    <Col md={4}>
                                        <Label>Tiền tệ</Label>
                                    </Col>
                                    <Col md={8}>
                                        <Select
                                            value={
                                                this.state.currencies
                                                    .map(c => ({ value: c.name, label: c.name }))
                                                    .find(option => option.value === this.state.buyer.currency) || null
                                            }
                                            onChange={selected =>
                                                this.setState(prevState => ({
                                                    buyer: { ...prevState.buyer, currency: selected.value },
                                                }))
                                            }
                                            options={this.state.currencies.map(c => ({
                                                value: c.name,
                                                label: c.name,
                                            }))}
                                            placeholder="Chọn loại tiền"
                                        />
                                    </Col>
                                </Row>
                                <Row className="mb-3">
                                    <Col md={4}>
                                        <Label>Ví khách mua</Label>
                                    </Col>
                                    <Col md={8}>
                                        <Input
                                            type="text"
                                            name="buyerWallet"
                                            id="buyerWallet"
                                            value={buyer.wallet}
                                            onChange={e => {
                                                const sanitizedValue = e.target.value.replace(/\s/g, "");
                                                this.setState(prevState => ({
                                                    buyer: { ...prevState.buyer, wallet: sanitizedValue },
                                                }));
                                            }}
                                        />
                                    </Col>
                                </Row>
                                <Row className="mb-3">
                                    <Col md={4}>
                                        <Label>Số tiền giao dịch</Label>
                                    </Col>
                                    <Col md={8}>
                                        <input
                                            type="text"
                                            className="form-control"
                                            name="buyerAmount"
                                            value={this.state.buyer.amount}
                                            onChange={e => {
                                                const rawValue = e.target.value.replace(/,/g, "");

                                                if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
                                                    const numericValue = parseFloat(rawValue) || 0;
                                                    const newValue = rawValue.endsWith(".") ? rawValue : numericValue < 0 ? 0 : numericValue;
                                                    this.setState(prevState => ({
                                                        buyer: {
                                                            ...prevState.buyer,
                                                            amount: newValue,
                                                        },
                                                    }));
                                                }
                                            }}
                                            onPaste={e => {
                                                e.preventDefault();
                                                let pastedText = e.clipboardData.getData("text");
                                                const rawValue = pastedText.replace(/,/g, "");

                                                if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
                                                    const numericValue = parseFloat(rawValue) || 0;
                                                    const newValue = rawValue.endsWith(".") ? rawValue : numericValue < 0 ? 0 : numericValue;
                                                    this.setState(prevState => ({
                                                        buyer: {
                                                            ...prevState.buyer,
                                                            amount: newValue,
                                                        },
                                                    }));
                                                }
                                            }}
                                        />
                                    </Col>
                                </Row>

                                <Row className="mb-3">
                                    <Col md={4}>
                                        <Label>Tiền tip</Label>
                                    </Col>
                                    <Col md={8}>
                                        <input
                                            type="text"
                                            className="form-control"
                                            name="buyerBonus"
                                            value={this.state.buyer.bonus}
                                            onChange={e => {
                                                const rawValue = e.target.value.replace(/,/g, "");

                                                if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
                                                    const numericValue = parseFloat(rawValue) || 0;
                                                    const newValue = rawValue.endsWith(".") ? rawValue : numericValue < 0 ? 0 : numericValue;
                                                    this.setState(prevState => ({
                                                        buyer: {
                                                            ...prevState.buyer,
                                                            bonus: newValue,
                                                        },
                                                    }));
                                                }
                                            }}
                                            onPaste={e => {
                                                e.preventDefault();
                                                let pastedText = e.clipboardData.getData("text");
                                                const rawValue = pastedText.replace(/,/g, "");

                                                if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
                                                    const numericValue = parseFloat(rawValue) || 0;
                                                    const newValue = rawValue.endsWith(".") ? rawValue : numericValue < 0 ? 0 : numericValue;
                                                    this.setState(prevState => ({
                                                        buyer: {
                                                            ...prevState.buyer,
                                                            bonus: newValue,
                                                        },
                                                    }));
                                                }
                                            }}
                                        />
                                    </Col>
                                </Row>
                            </Col>
                            <Col lg={6} xs={12} sm={12} className="ps-2">
                                <Row className="mb-3">
                                    <Col md={4}>
                                        <Label>
                                            Tạo cho <span className="fw-bold text-danger">BÊN BÁN</span>?
                                        </Label>
                                    </Col>
                                    <Col md={8}>
                                        <div
                                            className="switch has-switch me-2"
                                            data-on-label="ON"
                                            data-off-label="OFF"
                                            onClick={this.handleSellerClick}>
                                            <div
                                                className={cx("switch-animate", {
                                                    "switch-on": isSellerToggleOn,
                                                    "switch-off": !isSellerToggleOn,
                                                })}>
                                                <input type="checkbox" />
                                                <span className="switch-left bg-info">ON</span>
                                                <label>&nbsp;</label>
                                                <span className="switch-right bg-info">OFF</span>
                                            </div>
                                        </div>
                                    </Col>
                                </Row>
                                <Row className="mb-2">
                                    <Col md={4}>
                                        <Label>Khách bán</Label>
                                    </Col>
                                    <Col md={4} xs={4} className="pe-1">
                                        <InputGroup>
                                            <div className="input-group-text" style={{ padding: "0.1rem 0.2rem" }}>
                                                <AvatarImage
                                                    src={
                                                        this.props.seller && this.props.seller.avatar
                                                            ? this.props.seller.avatar
                                                            : "https://mayman.tathanhan.vn/images/avatars/null_avatar.png"
                                                    }
                                                    name={this.props.seller?.nameCustomer}
                                                    facebookId={this.props.seller?.facebookId}
                                                    size={29}
                                                />
                                            </div>
                                            <Input type="text" name="sellerName" id="sellerName" value={this.props.seller?.nameCustomer} disabled />
                                        </InputGroup>
                                    </Col>
                                    <Col md={4} xs={4} className="ps-1">
                                        <InputGroup>
                                            <Input
                                                type="text"
                                                name="sellerId"
                                                id="sellerId"
                                                value={this.props.seller?.facebookId}
                                                disabled
                                                autoComplete="off"
                                            />
                                            <div className="input-group-text">
                                                <a
                                                    href={`https://www.facebook.com/${this.props.seller?.facebookId}`}
                                                    rel="noreferrer"
                                                    target="_blank">
                                                    <FontAwesomeIcon icon={faFacebook} size="lg" />
                                                </a>
                                            </div>
                                        </InputGroup>
                                    </Col>
                                </Row>
                                <Row className="mb-3">
                                    <Col md={4}></Col>
                                    <Col md={8}>
                                        <Select
                                            isMulti
                                            styles={customStyles}
                                            value={transformTags(this.props.seller?.tags || [])}
                                            placeholder="Tags ..."
                                            components={{ DropdownIndicator, ClearIndicator, IndicatorSeparator }}
                                            isDisabled
                                        />
                                    </Col>
                                </Row>
                                <Row className="mb-3">
                                    <Col md={4}>
                                        <Label>Ngân hàng khách bán</Label>
                                    </Col>
                                    <Col md={8}>
                                        <Select
                                            value={
                                                this.state.currencies
                                                    .map(c => ({ value: c.name, label: c.name }))
                                                    .find(option => option.value === this.state.seller.currency) || null
                                            }
                                            onChange={selected =>
                                                this.setState(prevState => ({
                                                    seller: { ...prevState.seller, currency: selected.value },
                                                }))
                                            }
                                            options={this.state.currencies.map(c => ({
                                                value: c.name,
                                                label: c.name,
                                            }))}
                                            placeholder="Chọn loại tiền"
                                        />
                                    </Col>
                                </Row>
                                <Row className="mb-3">
                                    <Col md={4}>
                                        <Label>Ví khách bán</Label>
                                    </Col>
                                    <Col md={8}>
                                        <Input
                                            type="text"
                                            name="sellerWallet"
                                            id="sellerWallet"
                                            value={seller.wallet}
                                            onChange={e => {
                                                const sanitizedValue = e.target.value.replace(/\s/g, "");
                                                this.setState(prevState => ({
                                                    seller: { ...prevState.seller, wallet: sanitizedValue },
                                                }));
                                            }}
                                        />
                                    </Col>
                                </Row>
                                <Row className="mb-3">
                                    <Col md={4}>
                                        <Label>Số tiền giao dịch</Label>
                                    </Col>
                                    <Col md={8}>
                                        <input
                                            type="text"
                                            className="form-control"
                                            name="sellerAmount"
                                            value={this.state.seller.amount}
                                            onChange={e => {
                                                const rawValue = e.target.value.replace(/,/g, "");

                                                if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
                                                    const numericValue = parseFloat(rawValue) || 0;
                                                    const newValue = rawValue.endsWith(".") ? rawValue : numericValue < 0 ? 0 : numericValue;
                                                    this.setState(prevState => ({
                                                        seller: {
                                                            ...prevState.seller,
                                                            amount: newValue,
                                                        },
                                                    }));
                                                }
                                            }}
                                            onPaste={e => {
                                                e.preventDefault();
                                                let pastedText = e.clipboardData.getData("text");
                                                const rawValue = pastedText.replace(/,/g, "");

                                                if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
                                                    const numericValue = parseFloat(rawValue) || 0;
                                                    const newValue = rawValue.endsWith(".") ? rawValue : numericValue < 0 ? 0 : numericValue;
                                                    this.setState(prevState => ({
                                                        seller: {
                                                            ...prevState.seller,
                                                            amount: newValue,
                                                        },
                                                    }));
                                                }
                                            }}
                                        />
                                    </Col>
                                </Row>

                                <Row className="mb-3">
                                    <Col md={4}>
                                        <Label>Tiền tip</Label>
                                    </Col>
                                    <Col md={8}>
                                        <input
                                            type="text"
                                            className="form-control"
                                            name="sellerBonus"
                                            value={this.state.seller.bonus}
                                            onChange={e => {
                                                const rawValue = e.target.value.replace(/,/g, "");

                                                if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
                                                    const numericValue = parseFloat(rawValue) || 0;
                                                    const newValue = rawValue.endsWith(".") ? rawValue : numericValue < 0 ? 0 : numericValue;
                                                    this.setState(prevState => ({
                                                        seller: {
                                                            ...prevState.seller,
                                                            bonus: newValue,
                                                        },
                                                    }));
                                                }
                                            }}
                                            onPaste={e => {
                                                e.preventDefault();
                                                let pastedText = e.clipboardData.getData("text");
                                                const rawValue = pastedText.replace(/,/g, "");

                                                if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
                                                    const numericValue = parseFloat(rawValue) || 0;
                                                    const newValue = rawValue.endsWith(".") ? rawValue : numericValue < 0 ? 0 : numericValue;
                                                    this.setState(prevState => ({
                                                        seller: {
                                                            ...prevState.seller,
                                                            bonus: newValue,
                                                        },
                                                    }));
                                                }
                                            }}
                                        />
                                    </Col>
                                </Row>
                            </Col>
                        </Row>
                    </ModalBody>
                    <ModalFooter>
                        <Button color="link" onClick={this.toggle}>
                            Hủy
                        </Button>
                        <Button color="primary" onClick={this.handleUpdateCryptoBill} disabled={this.state.loading}>
                            {this.state.loading ? "Đang sửa..." : "Chỉnh sửa"}
                        </Button>{" "}
                    </ModalFooter>
                </Modal>

                <SweetAlert title={this.state.errorMsg} show={this.state.alert} type="error" onConfirm={() => this.setState({ alert: false })} />
            </Fragment>
        );
    }
}

const mapStateToProps = state => ({
    totalAmount: state.cryptoBox.box ? state.cryptoBox.box.amount / cryptoNum : 0,
    loading: state.cryptoBill?.loading || false,
    cryptoBill: state.cryptoBill.cryptoBill,
    buyer: state.cryptoBox.box ? state.cryptoBox.box.buyer : null,
    seller: state.cryptoBox.box ? state.cryptoBox.box.seller : null,
});

const mapDispatchToProps = {
    getBoxById,
    getCryptoBillById,
    switchCryptoBill,
    confirmCryptoBill,
};

export default connect(mapStateToProps, mapDispatchToProps)(withRouter(Box));
