import React, { Component, Fragment } from "react";

import {
    Button,
    Card,
    CardBody,
    CardTitle,
    Col,
    Container,
    Dropdown,
    DropdownItem,
    DropdownMenu,
    DropdownToggle,
    FormText,
    Input,
    InputGroup,
    Label,
} from "reactstrap";
import Select from "react-select";

import Row from "../Components/GuidedTours/Examples/Row";
import AppSidebar from "../../Layout/AppSidebar";
import AppHeader from "../../Layout/AppHeader";
import { connect } from "react-redux";
import cx from "classnames";

import SweetAlert from "react-bootstrap-sweetalert";
import { createCryptoTransaction } from "../../services/cryptoTransactionService";
import CopyToClipboard from "react-copy-to-clipboard";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCopy, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { setCryptoTransaction } from "../../reducers/cryptoTransactionSlice";
import { getFBInfo, getInfoService, getSenderInfo, updateBoxService } from "../../services/cryptoBoxTransactionService";
import { IoIosRefresh } from "react-icons/io";

import { library } from "@fortawesome/fontawesome-svg-core";
import { fab } from "@fortawesome/free-brands-svg-icons";
import CheckUID from "../../Layout/CheckUID";
import { transformTags } from "../Box";
import { fetchTags } from "../../services/tagService";
import { findColorByValue } from "../Tag/Tables";
import { checkScamService } from "../../services/customerService";
import StatusBadge from "../Transactions/Tables/StatusBadge";
import { fetchTrueCrypto } from "../../services/cryptoServce";
import { fetchCryptoFee } from "../../services/cryptoFeeService";
import { cryptoNum } from "../../utils/variables";

const DropdownIndicator = () => null;
const ClearIndicator = () => null;
const IndicatorSeparator = () => null;

library.add(fab, faSpinner);

export const typeFee = [
    { name: "Bên mua chịu phí", value: "buyer" },
    { name: "Bên bán chịu phí", value: "seller" },
    { name: "Chia đôi", value: "split" },
    { name: "Miễn phí", value: "free" },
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
    option: (styles, { data, isFocused, isSelected }) => ({
        ...styles,
        color: data.color,
        cursor: "pointer",
    }),
};

class CreateCryptoTransaction extends Component {
    constructor(props) {
        super(props);
        this.state = {
            isMobile: window.innerWidth < 768,
            value: [],
            crypto: [],
            fee: [],
            copied: false,
            loading: false,
            infoLoading: false,
            alert: false,
            errorMsg: "",
            isCreated: false,
            textCopy: "",
            senders: [],
            buyerOpen: false,
            sellerOpen: false,
            buyerSender: null,
            sellerSender: null,
            tags: [],
            buyerScam: false,
            sellerScam: false,
            buyerScamMsg: [],
            sellerScamMsg: [],
            input: {
                isToggleOn: true,
                amount: 0,
                cryptoId: "",
                bonus: 0,
                fee: 0,
                messengerId: "",
                typeFee: "buyer",
                typeBox: "facebook",
                isEncrypted: false,
            },
            updateBox: {
                buyerId: "",
                sellerId: "",
                tags: [],
                sellerTags: [],
                buyerTags: [],
            },
            markUpdateBox: null,
        };
        this.toggleBuyer = this.toggleBuyer.bind(this);
        this.toggleSeller = this.toggleSeller.bind(this);
    }

    componentDidMount() {
        window.addEventListener("resize", this.updateScreenSize);
        this.getFee();
        this.getTags();
        this.getCrypto();
        const queryParams = new URLSearchParams(this.props.location.search);
        const messengerId = queryParams.get("messengerId");
        if (messengerId) {
            this.setState({ input: { ...this.state.input, messengerId } });
        }
    }

    componentDidUpdate(prevProps, prevState) {
        if (prevState.updateBox.buyerId !== this.state.updateBox.buyerId) {
            this.checkScam(this.state.updateBox.buyerId);
        }
        if (prevState.updateBox.sellerId !== this.state.updateBox.sellerId) {
            this.checkScam(this.state.updateBox.sellerId);
        }
    }

    componentWillUnmount() {
        window.removeEventListener("resize", this.updateScreenSize);
    }

    checkScam = async facebookId => {
        try {
            const data = await checkScamService({ facebookId });

            if (data.status) {
                let msg = [];

                if (data.data.blackList) {
                    msg.push("Tài khoản này thuộc blacklist");
                }
                const activeTags = data.data.tags.filter(item => item.isOn === true);

                if (activeTags.length > 0) {
                    msg = msg.concat(activeTags.map(item => `Tài khoản này bị gắn tag ${item.name}`));
                }

                if (this.state.updateBox.buyerId === facebookId) {
                    if (msg.length > 0) {
                        this.setState({
                            buyerScamMsg: msg,
                            buyerScam: true,
                        });
                    } else {
                        this.setState({
                            buyerScamMsg: [],
                            buyerScam: false,
                        });
                    }
                }
                if (this.state.updateBox.sellerId === facebookId) {
                    if (msg.length > 0) {
                        this.setState({
                            sellerScamMsg: msg,
                            sellerScam: true,
                        });
                    } else {
                        this.setState({
                            sellerScamMsg: [],
                            sellerScam: false,
                        });
                    }
                }
            } else {
                if (this.state.updateBox.buyerId === facebookId) {
                    this.setState({
                        buyerScamMsg: [],
                        buyerScam: false,
                    });
                } else if (this.state.updateBox.sellerId === facebookId) {
                    this.setState({
                        sellerScamMsg: [],
                        sellerScam: false,
                    });
                }
            }
        } catch (err) {
            console.error(err);
        }
    };

    updateScreenSize = () => {
        this.setState({ isMobile: window.innerWidth < 576 });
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

    getCrypto = async () => {
        const res = await fetchTrueCrypto();
        this.setState({
            crypto: res.data,
        });
    };

    toggleBuyer() {
        this.setState({
            buyerOpen: !this.state.buyerOpen,
        });
    }

    toggleSeller() {
        this.setState({
            sellerOpen: !this.state.sellerOpen,
        });
    }

    onChange = ({ target: { value } }) => {
        this.setState({ textCopy: value, copied: false });
    };

    onCopy = () => {
        this.setState({ copied: true });
    };

    handleAmountChange = rawValueStr => {
        const numericValue = parseFloat(rawValueStr) || 0;

        let fee = 0;
        const feeItem = this.state.fee.find(item => numericValue >= item.min && numericValue <= item.max);
        if (feeItem) {
            fee = feeItem.feeDefault;
        }

        const newAmount = rawValueStr.endsWith(".") ? rawValueStr : numericValue < 0 ? 0 : numericValue;

        this.setState(prevState => ({
            input: {
                ...prevState.input,
                amount: newAmount,
                fee: fee,
            },
        }));
    };

    removeVietnameseAccents = str => {
        return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    };

    handleInputChange = e => {
        const { name, value } = e.target;
        const convertedValue = this.removeVietnameseAccents(value);
        this.setState(prevState => ({
            input: {
                ...prevState.input,
                [name]: convertedValue,
            },
        }));
    };

    handleSubmit = async e => {
        try {
            e.preventDefault();
            this.setState({ loading: true });
            console.log(this.state.input);
            if (this.state.input.isToggleOn) {
                const res = await createCryptoTransaction(this.state.input);
                await this.props.setCryptoTransaction(res.cryptoTransaction);
                const crypto = this.state.crypto.find(c => c._id === this.state.input.cryptoId);
                this.setState({
                    isCreated: true,
                    loading: false,
                    infoLoading: true,
                    textCopy: `${crypto.wallet}
-----------------------
💵 Số tiền: ${this.props.cryptoTransaction.amount / cryptoNum} USDT
💎 Phí: ${this.props.cryptoTransaction.fee / cryptoNum} USDT
📝 Mã check: ${this.props.cryptoTransaction.checkCode}
-----------------------
🎯 Check tại: https://check.tathanhan.com/${this.props.cryptoTransaction.checkCode}`,
                });

                const boxData = await getInfoService(res.box._id);
                const box = boxData.data;

                const data = await getSenderInfo(box._id);
                this.setState({ senders: data.senders });
                this.setState({
                    updateBox: {
                        ...this.state.updateBox,
                        tags: transformTags(box.tags),
                    },
                });
                if (box.buyer) {
                    this.setState({
                        buyerSender: box.buyer,
                        updateBox: {
                            ...this.state.updateBox,
                            buyerId: box.buyer.facebookId,
                            buyerTags: transformTags(box.buyer.tags),
                        },
                    });
                }

                if (box.seller) {
                    this.setState({
                        sellerSender: box.seller,
                        updateBox: {
                            ...this.state.updateBox,
                            sellerId: box.seller.facebookId,
                            sellerTags: transformTags(box.seller.tags),
                        },
                    });
                }
                this.setState({ infoLoading: false });
            } else {
                const { amount = 0, cryptoId, bonus = 0, fee = 0, typeFee } = this.state.input;
                if (!cryptoId || !typeFee || (amount === 0 && bonus === 0)) {
                    this.setState({ loading: false });
                    return this.setState({
                        alert: true,
                        errorMsg: "Vui lòng nhập đầy đủ",
                    });
                }

                // let oriAmount = Number(amount);
                // let totalAmount = Number(amount);

                // if (typeFee === "buyer") {
                //     totalAmount += Number(fee);
                // } else if (typeFee === "seller") {
                //     oriAmount -= Number(fee);
                // } else if (typeFee === "split") {
                //     oriAmount -= Number(fee) / 2;
                //     totalAmount += Number(fee) / 2;
                // }
                const crypto = this.state.crypto.find(c => c._id === this.state.input.cryptoId);
                this.setState({
                    isCreated: true,
                    textCopy: `${crypto.wallet}
-----------------------
💵 Số tiền: ${amount} USDT
💎 Phí: ${fee} USDT
-----------------------`,
                });
                setTimeout(() => {
                    this.setState({ loading: false });
                }, 1000);
            }
        } catch (error) {
            console.log(error);
            this.setState({
                alert: true,
                errorMsg: error,
            });
            this.setState({ loading: false, infoLoading: false });
        }
    };

    handleRecreate = async () => {
        try {
            this.setState({
                copied: false,
                loading: false,
                alert: false,
                errorMsg: "",
                isCreated: false,
                textCopy: "",
                input: {
                    ...this.state.input,
                    amount: 0,
                    bonus: 0,
                    fee: 0,
                    messengerId: "",
                    typeFee: "buyer",
                    typeBox: "facebook",
                    isEncrypted: false,
                },
                updateBox: {
                    buyerId: "",
                    sellerId: "",
                },
                senders: [],
                buyerOpen: false,
                sellerOpen: false,
                buyerSender: null,
                sellerSender: null,
            });
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
            this.setState({ loading: false });
        }
    };

    handleRedirect = async () => {
        try {
            this.setState({ loading: true });
            if (this.state.updateBox !== this.state.markUpdateBox) {
                await updateBoxService(this.props.cryptoTransaction.boxId, this.state.updateBox);
                this.setState({ markUpdateBox: this.state.updateBox });
            }
            this.setState({ loading: false });

            window.location.href = `/crypto-box/${this.props.cryptoTransaction.boxId}`;
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
            this.setState({ loading: false });
        }
    };

    handleSave = async () => {
        try {
            this.setState({ loading: true });
            if (this.state.updateBox !== this.state.markUpdateBox) {
                await updateBoxService(this.props.cryptoTransaction.boxId, this.state.updateBox);
                this.setState({ markUpdateBox: this.state.updateBox });
            }
            this.setState({ loading: false });
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
            this.setState({ loading: false });
        }
    };

    getFB = async id => {
        try {
            this.setState({ loading: true });
            await getFBInfo(id);
            const data = await getSenderInfo(this.props.cryptoTransaction.boxId);
            this.setState({ senders: data.senders });
            if (this.state.updateBox.buyerId) {
                const result = this.state.senders.find(item => item.facebookId === this.state.updateBox.buyerId);
                this.setState({ buyerSender: result });
            }
            if (this.state.updateBox.sellerId) {
                const result = this.state.senders.find(item => item.facebookId === this.state.updateBox.sellerId);
                this.setState({ sellerSender: result });
            }
            this.setState({ loading: false });
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
                loading: false,
            });
        }
    };

    render() {
        const input = this.state.input;
        return (
            <Fragment>
                <AppHeader />
                {/* <QuickAnswer /> */}
                <CheckUID />
                <div className="app-main">
                    <AppSidebar />
                    <div className="app-main__outer">
                        <div className="app-main__inner" style={this.state.isMobile ? { padding: 0 } : {}}>
                            <Container fluid>
                                <Card className="main-card mb-3" onKeyDown={e => e.key === "Enter" && !this.state.loading && this.handleSubmit(e)}>
                                    <CardTitle></CardTitle>
                                    <CardBody>
                                        <Row>
                                            <Col sm={6}>
                                                <Row className="mb-4">
                                                    <Col sm={3} xs={6}>
                                                        <Label>
                                                            Tạo <span className="fw-bold text-danger">GDTG crypto</span>
                                                        </Label>
                                                    </Col>
                                                    <Col sm={3} xs={6}></Col>
                                                    <Col sm={6} xs={12}>
                                                        <Select
                                                            value={
                                                                ["facebook"]
                                                                    .map(platform => ({
                                                                        value: platform,
                                                                        label: platform,
                                                                    }))
                                                                    .find(option => option.value === this.state.input.typeBox) || {
                                                                    value: "facebook",
                                                                    label: "facebook",
                                                                }
                                                            }
                                                            onChange={selected => {
                                                                this.setState({
                                                                    input: {
                                                                        ...this.state.input,
                                                                        typeBox: selected.value,
                                                                    },
                                                                });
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
                                                    <Col sm={12} xs={12}>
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
                                                    {this.state.input.cryptoId &&
                                                        (() => {
                                                            const selectedCrypto = this.state.crypto.find(c => c._id === this.state.input.cryptoId);
                                                            return selectedCrypto ? (
                                                                <label className="fw-bold text-danger mt-2" style={{ whiteSpace: "pre-line" }}>{selectedCrypto.wallet}</label>
                                                            ) : null;
                                                        })()}
                                                </Row>
                                                <Row className="mb-4">
                                                    <Col
                                                        sm={4}
                                                        xs={12}
                                                        className={cx({
                                                            "mb-4": this.state.isMobile,
                                                        })}>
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
                                                    <Col
                                                        sm={4}
                                                        xs={12}
                                                        className={cx({
                                                            "ps-2": !this.state.isMobile,
                                                        })}>
                                                        <Label>Phí</Label>
                                                        <Input
                                                            type="text"
                                                            name="fee"
                                                            value={this.state.input.fee}
                                                            onChange={e => {
                                                                const rawValue = e.target.value.replace(/,/g, "");

                                                                if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
                                                                    const numericValue = parseFloat(rawValue) || 0;
                                                                    const newValue = rawValue.endsWith(".")
                                                                        ? rawValue
                                                                        : numericValue < 0
                                                                        ? 0
                                                                        : numericValue;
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
                                                    <Col
                                                        sm={4}
                                                        xs={12}
                                                        className={cx({
                                                            "ps-2": !this.state.isMobile,
                                                        })}>
                                                        <Label>Tiền tip</Label>
                                                        <Input
                                                            type="text"
                                                            name="bonus"
                                                            value={this.state.input.bonus}
                                                            onChange={e => {
                                                                const rawValue = e.target.value.replace(/,/g, "");

                                                                if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
                                                                    const numericValue = parseFloat(rawValue) || 0;
                                                                    const newValue = rawValue.endsWith(".")
                                                                        ? rawValue
                                                                        : numericValue < 0
                                                                        ? 0
                                                                        : numericValue;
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
                                                    <Col
                                                        sm={6}
                                                        xs={12}
                                                        className={cx({
                                                            "pe-2": !this.state.isMobile,
                                                        })}>
                                                        <Input
                                                            type="text"
                                                            name="messengerId"
                                                            id="messengerId"
                                                            placeholder="Messenger ID"
                                                            value={input.messengerId}
                                                            disabled={this.state.isCreated}
                                                            onChange={e => {
                                                                const value = e.target.value;
                                                                const match = value.match(/(\d+)/);
                                                                this.setState(prevState => ({
                                                                    input: {
                                                                        ...prevState.input,
                                                                        messengerId: match ? match[0] : "",
                                                                    },
                                                                }));
                                                            }}
                                                        />
                                                    </Col>
                                                    <Col
                                                        sm={6}
                                                        xs={12}
                                                        className={cx({
                                                            "ps-2": !this.state.isMobile,
                                                        })}>
                                                        <Select
                                                            value={
                                                                typeFee
                                                                    .map(option => ({
                                                                        value: option.value,
                                                                        label: option.name,
                                                                    }))
                                                                    .find(option => option.value === this.state.input.typeFee) || null
                                                            }
                                                            onChange={selected =>
                                                                this.setState(prevState => ({
                                                                    input: {
                                                                        ...prevState.input,
                                                                        typeFee: selected?.value,
                                                                    },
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

                                                <Row className="mb-4">
                                                    <Label className="me-3">Box mã hóa ? </Label>
                                                    <Input
                                                        id="isEncrypted"
                                                        type="checkbox"
                                                        checked={this.state.input.isEncrypted}
                                                        onChange={() => {
                                                            this.setState({
                                                                input: {
                                                                    ...this.state.input,
                                                                    isEncrypted: !this.state.input.isEncrypted,
                                                                },
                                                            });
                                                        }}
                                                    />
                                                </Row>

                                                {this.state.isCreated && (
                                                    <>
                                                        <Row className="mb-4">
                                                            <div>
                                                                <Label>Trạng thái: &nbsp;</Label>
                                                                <StatusBadge status={this.props.cryptoTransaction.status} />
                                                            </div>
                                                        </Row>
                                                        <Row className="mb-4">
                                                            <Col sm={12} xs={12}>
                                                                <Label className="me-3">Tags của box </Label>
                                                            </Col>
                                                            <Col sm={12} xs={12}>
                                                                <Select
                                                                    isMulti
                                                                    options={this.state.tags}
                                                                    styles={customStyles}
                                                                    value={this.state.updateBox.tags}
                                                                    onChange={value => {
                                                                        this.setState(prevState => ({
                                                                            updateBox: {
                                                                                ...prevState.updateBox,
                                                                                tags: value,
                                                                            },
                                                                        }));
                                                                    }}
                                                                    placeholder="Tags ..."
                                                                    components={{
                                                                        DropdownIndicator,
                                                                        ClearIndicator,
                                                                        IndicatorSeparator,
                                                                    }}
                                                                />
                                                            </Col>
                                                        </Row>
                                                        <Row className="mb-4">
                                                            <Col
                                                                sm={12}
                                                                xs={12}
                                                                style={{
                                                                    position: "relative",
                                                                }}>
                                                                <textarea
                                                                    rows={11}
                                                                    cols={10}
                                                                    className="form-control"
                                                                    value={this.state.textCopy}
                                                                    disabled
                                                                />
                                                                <div
                                                                    style={{
                                                                        position: "absolute",
                                                                        right: 0,
                                                                        top: 0,
                                                                    }}>
                                                                    <CopyToClipboard onCopy={this.onCopy} text={this.state.textCopy}>
                                                                        <Button color="link">
                                                                            <FontAwesomeIcon icon={faCopy} color="#545cd8" size="lg" />
                                                                        </Button>
                                                                    </CopyToClipboard>
                                                                </div>

                                                                {this.state.copied ? (
                                                                    <FormText color="success">Text has been copied.</FormText>
                                                                ) : null}
                                                            </Col>
                                                        </Row>
                                                    </>
                                                )}
                                            </Col>
                                            <Col sm={6} xs={12}>
                                                {this.state.isCreated && (
                                                    <>
                                                        <Row className="mb-2 ms-2">
                                                            <Col md={12} xs={12}>
                                                                <Label>Bên mua</Label>
                                                            </Col>
                                                            <Col md={6} xs={6} className="pe-1">
                                                                <InputGroup>
                                                                    <Input
                                                                        type="text"
                                                                        name="buyerId"
                                                                        id="buyerId"
                                                                        value={this.state.updateBox.buyerId}
                                                                        onChange={e => {
                                                                            const value = e.target.value;
                                                                            const match = value.match(/(\d+)/);
                                                                            this.setState({
                                                                                updateBox: {
                                                                                    ...this.state.updateBox,
                                                                                    buyerId: match ? match[0] : "",
                                                                                },
                                                                                buyerOpen: false,
                                                                            });
                                                                        }}
                                                                        invalid={this.state.buyerScam}
                                                                        onClick={this.toggleBuyer}
                                                                        autoComplete="off"
                                                                    />
                                                                    <div className="input-group-text">
                                                                        <div
                                                                            role="button"
                                                                            disabled={this.state.loading || this.state.infoLoading}
                                                                            onClick={() => {
                                                                                this.state.buyerSender &&
                                                                                    !this.state.loading &&
                                                                                    !this.state.infoLoading &&
                                                                                    this.getFB(this.state.buyerSender.facebookId);
                                                                            }}>
                                                                            {this.state.loading || this.state.infoLoading ? (
                                                                                <FontAwesomeIcon
                                                                                    icon={["fas", "spinner"]}
                                                                                    pulse
                                                                                    fixedWidth
                                                                                    color="#545cd8"
                                                                                    size="lg"
                                                                                />
                                                                            ) : (
                                                                                <IoIosRefresh fontSize="18.7px" color="#545cd8" />
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </InputGroup>
                                                                {this.state.buyerScam && (
                                                                    <FormText color="danger">
                                                                        {this.state.buyerScamMsg.map((msg, index) => (
                                                                            <>
                                                                                <span key={index}>{msg}</span>
                                                                                <br />
                                                                            </>
                                                                        ))}
                                                                    </FormText>
                                                                )}
                                                                {this.state.senders.length > 0 && (
                                                                    <Dropdown
                                                                        isOpen={this.state.buyerOpen}
                                                                        toggle={this.toggleBuyer}
                                                                        style={{
                                                                            height: 0,
                                                                        }}>
                                                                        <DropdownToggle
                                                                            style={{
                                                                                width: 0,
                                                                                height: 0,
                                                                                padding: 0,
                                                                            }}></DropdownToggle>
                                                                        <DropdownMenu>
                                                                            {this.state.senders.map(sender => (
                                                                                <DropdownItem
                                                                                    key={sender.id}
                                                                                    onClick={() =>
                                                                                        this.setState({
                                                                                            buyerSender: sender,
                                                                                            updateBox: {
                                                                                                ...this.state.updateBox,
                                                                                                buyerId: sender.facebookId,
                                                                                            },
                                                                                        })
                                                                                    }>
                                                                                    <img
                                                                                        src={
                                                                                            sender && sender.avatar
                                                                                                ? sender.avatar
                                                                                                : "https://mayman.tathanhan.vn/images/avatars/null_avatar.png"
                                                                                        }
                                                                                        alt={sender.name}
                                                                                        style={{
                                                                                            width: 30,
                                                                                            height: 30,
                                                                                            borderRadius: "50%",
                                                                                            marginRight: 5,
                                                                                        }}
                                                                                    />
                                                                                    <div>
                                                                                        <p
                                                                                            style={{
                                                                                                margin: 0,
                                                                                            }}>
                                                                                            {sender.nameCustomer}
                                                                                        </p>
                                                                                        <p
                                                                                            style={{
                                                                                                margin: 0,
                                                                                                fontSize: "0.7rem",
                                                                                                color: "#6c757d",
                                                                                            }}>
                                                                                            {sender.facebookId}
                                                                                        </p>
                                                                                    </div>
                                                                                </DropdownItem>
                                                                            ))}
                                                                        </DropdownMenu>
                                                                    </Dropdown>
                                                                )}
                                                            </Col>
                                                            <Col md={6} xs={6} className="ps-1">
                                                                <InputGroup>
                                                                    <Input
                                                                        type="text"
                                                                        name="buyerName"
                                                                        id="buyerName"
                                                                        value={this.state.buyerSender?.nameCustomer}
                                                                        disabled
                                                                    />
                                                                    <div
                                                                        className="input-group-text"
                                                                        style={{
                                                                            padding: "0.1rem 0.44rem",
                                                                        }}>
                                                                        <a
                                                                            href={`https://www.facebook.com/${this.state.buyerSender?.facebookId}`}
                                                                            rel="noreferrer"
                                                                            target="_blank">
                                                                            <img
                                                                                src={
                                                                                    this.state.buyerSender && this.state.buyerSender.avatar
                                                                                        ? this.state.buyerSender.avatar
                                                                                        : "https://mayman.tathanhan.vn/images/avatars/null_avatar.png"
                                                                                }
                                                                                alt=""
                                                                                style={{
                                                                                    width: 29,
                                                                                    height: 29,
                                                                                    borderRadius: "50%",
                                                                                }}
                                                                            />
                                                                        </a>
                                                                    </div>
                                                                </InputGroup>
                                                            </Col>
                                                        </Row>
                                                        <Row className="mb-3 ms-2">
                                                            <Col md={12} xs={12}>
                                                                <Select
                                                                    isMulti
                                                                    options={this.state.tags}
                                                                    styles={customStyles}
                                                                    value={this.state.updateBox.buyerTags}
                                                                    onChange={value => {
                                                                        this.setState(prevState => ({
                                                                            updateBox: {
                                                                                ...prevState.updateBox,
                                                                                buyerTags: value,
                                                                            },
                                                                        }));
                                                                    }}
                                                                    placeholder="Tags ..."
                                                                    components={{
                                                                        DropdownIndicator,
                                                                        ClearIndicator,
                                                                        IndicatorSeparator,
                                                                    }}
                                                                />
                                                            </Col>
                                                        </Row>
                                                        <Row className="mb-2 ms-2">
                                                            <Col md={12} xs={12}>
                                                                <Label>Bên bán</Label>
                                                            </Col>
                                                            <Col md={6} xs={6} className="pe-1">
                                                                <InputGroup>
                                                                    <Input
                                                                        type="text"
                                                                        name="sellerId"
                                                                        id="sellerId"
                                                                        value={this.state.updateBox.sellerId}
                                                                        onChange={e => {
                                                                            const value = e.target.value;
                                                                            const match = value.match(/(\d+)/);
                                                                            this.setState({
                                                                                updateBox: {
                                                                                    ...this.state.updateBox,
                                                                                    sellerId: match ? match[0] : "",
                                                                                },
                                                                                sellerOpen: false,
                                                                            });
                                                                        }}
                                                                        invalid={this.state.sellerScam}
                                                                        onClick={this.toggleSeller}
                                                                        autoComplete="off"
                                                                    />
                                                                    <div className="input-group-text">
                                                                        <div
                                                                            role="button"
                                                                            disabled={this.state.loading || this.state.infoLoading}
                                                                            onClick={() => {
                                                                                this.state.sellerSender &&
                                                                                    !this.state.loading &&
                                                                                    !this.state.infoLoading &&
                                                                                    this.getFB(this.state.sellerSender.facebookId);
                                                                            }}>
                                                                            {this.state.loading || this.state.infoLoading ? (
                                                                                <FontAwesomeIcon
                                                                                    icon={["fas", "spinner"]}
                                                                                    pulse
                                                                                    fixedWidth
                                                                                    color="#545cd8"
                                                                                    size="lg"
                                                                                />
                                                                            ) : (
                                                                                <IoIosRefresh fontSize="18.7px" color="#545cd8" />
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </InputGroup>
                                                                {this.state.sellerScam && (
                                                                    <FormText color="danger">
                                                                        {this.state.sellerScamMsg.map((msg, index) => (
                                                                            <>
                                                                                <span key={index}>{msg}</span>
                                                                                <br />
                                                                            </>
                                                                        ))}
                                                                    </FormText>
                                                                )}
                                                                {this.state.senders.length > 0 && (
                                                                    <Dropdown
                                                                        isOpen={this.state.sellerOpen}
                                                                        toggle={this.toggleSeller}
                                                                        style={{
                                                                            height: 0,
                                                                        }}>
                                                                        <DropdownToggle
                                                                            style={{
                                                                                width: 0,
                                                                                height: 0,
                                                                                padding: 0,
                                                                            }}></DropdownToggle>
                                                                        <DropdownMenu>
                                                                            {this.state.senders.map(sender => (
                                                                                <DropdownItem
                                                                                    key={sender.id}
                                                                                    onClick={() =>
                                                                                        this.setState({
                                                                                            sellerSender: sender,
                                                                                            updateBox: {
                                                                                                ...this.state.updateBox,
                                                                                                sellerId: sender.facebookId,
                                                                                            },
                                                                                        })
                                                                                    }>
                                                                                    <img
                                                                                        src={
                                                                                            sender && sender.avatar
                                                                                                ? sender.avatar
                                                                                                : "https://mayman.tathanhan.vn/images/avatars/null_avatar.png"
                                                                                        }
                                                                                        alt={sender.name}
                                                                                        style={{
                                                                                            width: 30,
                                                                                            height: 30,
                                                                                            borderRadius: "50%",
                                                                                            marginRight: 5,
                                                                                        }}
                                                                                    />
                                                                                    <div>
                                                                                        <p
                                                                                            style={{
                                                                                                margin: 0,
                                                                                            }}>
                                                                                            {sender.nameCustomer}
                                                                                        </p>
                                                                                        <p
                                                                                            style={{
                                                                                                margin: 0,
                                                                                                fontSize: "0.7rem",
                                                                                                color: "#6c757d",
                                                                                            }}>
                                                                                            {sender.facebookId}
                                                                                        </p>
                                                                                    </div>
                                                                                </DropdownItem>
                                                                            ))}
                                                                        </DropdownMenu>
                                                                    </Dropdown>
                                                                )}
                                                            </Col>
                                                            <Col md={6} xs={6} className="ps-1">
                                                                <InputGroup>
                                                                    <Input
                                                                        type="text"
                                                                        name="sellerName"
                                                                        id="sellerName"
                                                                        value={this.state.sellerSender?.nameCustomer}
                                                                        disabled
                                                                    />
                                                                    <div
                                                                        className="input-group-text"
                                                                        style={{
                                                                            padding: "0.1rem 0.44rem",
                                                                        }}>
                                                                        <a
                                                                            href={`https://www.facebook.com/${this.state.sellerSender?.facebookId}`}
                                                                            rel="noreferrer"
                                                                            target="_blank">
                                                                            <img
                                                                                src={
                                                                                    this.state.sellerSender && this.state.sellerSender.avatar
                                                                                        ? this.state.sellerSender.avatar
                                                                                        : "https://mayman.tathanhan.vn/images/avatars/null_avatar.png"
                                                                                }
                                                                                alt=""
                                                                                style={{
                                                                                    width: 29,
                                                                                    height: 29,
                                                                                    borderRadius: "50%",
                                                                                }}
                                                                            />
                                                                        </a>
                                                                    </div>
                                                                </InputGroup>
                                                            </Col>
                                                        </Row>
                                                        <Row className="mb-3 ms-2">
                                                            <Col md={12} xs={12}>
                                                                <Select
                                                                    isMulti
                                                                    options={this.state.tags}
                                                                    styles={customStyles}
                                                                    value={this.state.updateBox.sellerTags}
                                                                    onChange={value => {
                                                                        this.setState(prevState => ({
                                                                            updateBox: {
                                                                                ...prevState.updateBox,
                                                                                sellerTags: value,
                                                                            },
                                                                        }));
                                                                    }}
                                                                    placeholder="Tags ..."
                                                                    components={{
                                                                        DropdownIndicator,
                                                                        ClearIndicator,
                                                                        IndicatorSeparator,
                                                                    }}
                                                                />
                                                            </Col>
                                                        </Row>
                                                        <p className="m-0 fst-italic">
                                                            * Nếu tên hoặc avatar khác so với trên nhóm chat thì phải bấm ↻ để cập nhật lại dữ liệu
                                                            mới nhất của người dùng
                                                        </p>
                                                    </>
                                                )}
                                            </Col>
                                        </Row>

                                        <Row>
                                            <div className="btn-actions-pane-right">
                                                <div>
                                                    {this.state.isCreated ? (
                                                        <>
                                                            <div
                                                                style={{
                                                                    display: "inline-block",
                                                                }}>
                                                                <Button
                                                                    className="btn me-2 mt-2 btn-secondary"
                                                                    style={{
                                                                        width: 120,
                                                                    }}
                                                                    onClick={this.handleRedirect}
                                                                    disabled={this.state.loading}>
                                                                    Chi tiết box
                                                                </Button>
                                                            </div>
                                                            <div
                                                                style={{
                                                                    display: "inline-block",
                                                                }}>
                                                                <Button
                                                                    className="btn me-2 mt-2 btn-success"
                                                                    style={{
                                                                        width: 120,
                                                                    }}
                                                                    onClick={this.handleSave}
                                                                    disabled={this.state.loading}>
                                                                    Lưu khách hàng
                                                                </Button>
                                                            </div>
                                                            <div
                                                                style={{
                                                                    display: "inline-block",
                                                                }}>
                                                                <Button
                                                                    className="btn-wide me-2 mt-2 btn-dashed w-100"
                                                                    color="primary"
                                                                    disabled={this.state.loading}
                                                                    onClick={this.handleRecreate}>
                                                                    {this.state.loading ? "Đang tạo..." : "Tạo lại GDTG"}
                                                                </Button>
                                                            </div>
                                                        </>
                                                    ) : (
                                                        <Button
                                                            className="btn-wide me-2 mt-2 btn-dashed w-100"
                                                            color="primary"
                                                            onClick={this.handleSubmit}
                                                            disabled={this.state.loading}>
                                                            {this.state.loading ? "Đang tạo..." : "Tạo GDTG"}
                                                        </Button>
                                                    )}
                                                </div>
                                            </div>
                                        </Row>
                                    </CardBody>
                                </Card>
                            </Container>
                        </div>
                    </div>
                </div>
                <SweetAlert title={this.state.errorMsg} show={this.state.alert} type="error" onConfirm={() => this.setState({ alert: false })} />
            </Fragment>
        );
    }
}

const mapStateToProps = state => ({
    cryptoTransaction: state.cryptoTransaction.cryptoTransaction || {
        _id: "",
        amount: 0,
        cryptoId: null,
        bonus: 0,
        boxId: "",
        fee: "",
        status: 1,
        messengerId: "",
        totalAmount: "",
        typeFee: "",
        createdAt: "",
        updatedAt: "",
        checkCode: "",
    },
    loading: state.cryptoTransaction.loading || false,
});

const mapDispatchToProps = {
    setCryptoTransaction,
};

export default connect(mapStateToProps, mapDispatchToProps)(CreateCryptoTransaction);
