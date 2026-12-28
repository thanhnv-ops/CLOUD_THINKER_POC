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
import { fetchFee } from "../../services/feeService";
import { createTransaction } from "../../services/transactionService";
import CopyToClipboard from "react-copy-to-clipboard";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCopy, faSpinner } from "@fortawesome/free-solid-svg-icons";
import StatusBadge from "../Transactions/Tables/StatusBadge";
import { setTransaction } from "../../reducers/transactionsSlice";
import { getFBInfo, getInfoService, getSenderInfo, updateBoxService } from "../../services/boxService";
import { IoIosRefresh } from "react-icons/io";

import { library } from "@fortawesome/fontawesome-svg-core";
import { fab } from "@fortawesome/free-brands-svg-icons";
import CheckUID from "../../Layout/CheckUID";
import { transformTags } from "../Box";
import { fetchTags } from "../../services/tagService";
import { findColorByValue } from "../Tag/Tables";
import QRCodeImage from "./QRCode/image";
import { checkScamService } from "../../services/customerService";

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

class CreateTransaction extends Component {
    constructor(props) {
        super(props);
        this.state = {
            isMobile: window.innerWidth < 768,
            value: [],
            bankAccounts: this.props.bankAccounts,
            fee: [],
            copied: false,
            imageCopied: false,
            loading: false,
            infoLoading: false,
            alert: false,
            errorMsg: "",
            isCreated: false,
            textCopy: "",
            linkQr: "",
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
                amount: 0,
                bankId: "",
                bonus: 0,
                content: "",
                fee: 0,
                messengerId: "",
                typeFee: "buyer",
                typeBox: "facebook",
                isToggleOn: true,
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
        this.handleClick = this.handleClick.bind(this);
        this.toggleBuyer = this.toggleBuyer.bind(this);
        this.toggleSeller = this.toggleSeller.bind(this);
    }

    componentDidMount() {
        window.addEventListener("resize", this.updateScreenSize);
        this.getFee();
        this.getTags();
        const queryParams = new URLSearchParams(this.props.location.search);
        const messengerId = queryParams.get("messengerId");
        if (messengerId) {
            this.setState({ input: { ...this.state.input, messengerId } });
        }
    }

    componentDidUpdate(prevProps, prevState) {
        if (prevProps.bankAccounts !== this.props.bankAccounts) {
            this.setState({ bankAccounts: this.props.bankAccounts });
        }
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
        const data = await fetchFee();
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

    copyImageToClipboard = async () => {
        try {
            if (this.state.linkQr === "") {
                this.setState({
                    alert: true,
                    errorMsg: "Vui lòng đợi ảnh tải xong",
                });
            } else {
                const response = await fetch(this.state.linkQr);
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

    handleSubmit = async e => {
        try {
            e.preventDefault();
            this.setState({ loading: true });
            if (this.state.input.isToggleOn) {
                const res = await createTransaction(this.state.input);
                await this.props.setTransaction(res.transaction);
                const bank = this.state.bankAccounts.find(bank => bank._id === this.state.input.bankId);
                this.setState({
                    isCreated: true,
                    loading: false,
                    infoLoading: true,
                    linkQr: `https://img.vietqr.io/image/${bank.binBank}-${bank.bankAccount}-nCr4dtn.png?amount=${
                        this.props.transaction.totalAmount + this.props.transaction.bonus
                    }&addInfo=${this.props.transaction.content}&accountName=${bank.bankAccountName}`,
                    textCopy: `🏦 ${bank.bankAccount} tại ${bank.bankName} - ${bank.bankAccountName}\n💵 Số tiền: ${new Intl.NumberFormat(
                        "en-US"
                    ).format(this.props.transaction.amount)} vnd\n💎 Phí: ${new Intl.NumberFormat("en-US").format(
                        this.props.transaction.fee
                    )} vnd\n📝 Nội dung: ${this.props.transaction.content} ${
                        this.props.transaction.checkCode
                    }\n-----------------------\n🎯 Check tại: https://check.tathanhan.com/${this.props.transaction.checkCode}`,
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
                await this.props.setTransaction({
                    _id: "",
                    amount: 0,
                    bankId: null,
                    bonus: 0,
                    boxId: "",
                    content: "",
                    fee: "",
                    status: 1,
                    messengerId: "",
                    linkQr: "",
                    totalAmount: "",
                    typeFee: "",
                    createdAt: "",
                    updatedAt: "",
                    decodeQr: "",
                    checkCode: "",
                });

                const { amount = 0, bankId, bonus = 0, content, fee = 0, typeFee } = this.state.input;
                if (!bankId || !typeFee || (amount === 0 && bonus === 0)) {
                    this.setState({ loading: false });
                    return this.setState({
                        alert: true,
                        errorMsg: "Vui lòng nhập đầy đủ",
                    });
                }

                let oriAmount = Number(amount);
                let totalAmount = Number(amount);

                if (typeFee === "buyer") {
                    totalAmount += Number(fee);
                } else if (typeFee === "seller") {
                    oriAmount -= Number(fee);
                } else if (typeFee === "split") {
                    oriAmount -= Number(fee) / 2;
                    totalAmount += Number(fee) / 2;
                }
                const bank = this.state.bankAccounts.find(bank => bank._id === this.state.input.bankId);
                this.setState({
                    isCreated: true,
                    linkQr: `https://img.vietqr.io/image/${bank.binBank}-${bank.bankAccount}-nCr4dtn.png?amount=${
                        Number(totalAmount) + Number(bonus)
                    }&addInfo=${content}&accountName=${bank.bankAccountName}`,
                    textCopy: `${bank.bankAccount} tại ${bank.bankName} - ${bank.bankAccountName}\nSố tiền: ${new Intl.NumberFormat("en-US").format(
                        amount
                    )} vnd\nPhí: ${new Intl.NumberFormat("en-US").format(fee)} vnd\nNội dung: ${content}`,
                });
                setTimeout(() => {
                    this.setState({ loading: false });
                }, 1000);
            }
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
            this.setState({ loading: false, infoLoading: false });
        }
    };

    handleRecreate = async () => {
        try {
            if (this.state.input.isToggleOn) {
                this.setState({ loading: true });
                if (this.state.updateBox !== this.state.markUpdateBox) {
                    await updateBoxService(this.props.transaction.boxId, this.state.updateBox);
                    this.setState({ markUpdateBox: this.state.updateBox });
                }
                this.setState({ loading: false });
            }
            this.setState({
                copied: false,
                imageCopied: false,
                loading: false,
                alert: false,
                errorMsg: "",
                isCreated: false,
                textCopy: "",
                linkQr: "",
                input: {
                    ...this.state.input,
                    amount: "",
                    bonus: "0",
                    content: "",
                    fee: "",
                    messengerId: "",
                    typeFee: "buyer",
                    typeBox: "facebook",
                    isToggleOn: true,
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
            if (this.state.input.isToggleOn) {
                this.setState({ loading: true });
                if (this.state.updateBox !== this.state.markUpdateBox) {
                    await updateBoxService(this.props.transaction.boxId, this.state.updateBox);
                    this.setState({ markUpdateBox: this.state.updateBox });
                }
                this.setState({ loading: false });
            }
            window.location.href = `/box/${this.props.transaction.boxId}`;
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
            if (this.state.input.isToggleOn) {
                this.setState({ loading: true });
                if (this.state.updateBox !== this.state.markUpdateBox) {
                    await updateBoxService(this.props.transaction.boxId, this.state.updateBox);
                    this.setState({ markUpdateBox: this.state.updateBox });
                }
                this.setState({ loading: false });
            }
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
            const data = await getSenderInfo(this.props.transaction.boxId);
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
                                                            Tạo <span className="fw-bold text-danger">GDTG</span>?
                                                        </Label>
                                                    </Col>
                                                    <Col sm={3} xs={6}>
                                                        <div
                                                            className="switch has-switch mb-2 me-2"
                                                            data-on-label="ON"
                                                            data-off-label="OFF"
                                                            onClick={this.handleClick}>
                                                            <div
                                                                className={cx("switch-animate", {
                                                                    "switch-on": input.isToggleOn,
                                                                    "switch-off": !input.isToggleOn,
                                                                })}>
                                                                <input type="checkbox" />
                                                                <span className="switch-left bg-info">ON</span>
                                                                <label>&nbsp;</label>
                                                                <span className="switch-right bg-info">OFF</span>
                                                            </div>
                                                        </div>
                                                    </Col>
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
                                                                this.state.bankAccounts
                                                                    .map(bank => ({
                                                                        value: bank._id,
                                                                        label: bank.bankName,
                                                                    }))
                                                                    .find(option => option.value === this.state.input.bankId) || null
                                                            }
                                                            onChange={selected => {
                                                                this.setState({
                                                                    input: {
                                                                        ...this.state.input,
                                                                        bankId: selected.value,
                                                                    },
                                                                });
                                                            }}
                                                            options={this.state.bankAccounts.map(bank => ({
                                                                value: bank._id,
                                                                label: bank.bankName,
                                                            }))}
                                                            placeholder="Chọn ngân hàng"
                                                        />
                                                    </Col>
                                                    {this.state.input.bankId &&
                                                        (() => {
                                                            const selectedBank = this.state.bankAccounts.find(
                                                                bank => bank._id === this.state.input.bankId
                                                            );
                                                            return selectedBank ? (
                                                                <label className="fw-bold text-danger mt-2">
                                                                    {selectedBank.bankName} - {selectedBank.bankAccountName} -{" "}
                                                                    {selectedBank.bankAccount}
                                                                </label>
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
                                                            value={new Intl.NumberFormat("en-US").format(this.state.input.amount)}
                                                            onChange={e => {
                                                                let rawValue = e.target.value.replace(/,/g, "");
                                                                let numericValue = parseInt(rawValue, 10) || 0;

                                                                this.handleAmountChange(numericValue);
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
                                                            value={new Intl.NumberFormat("en-US").format(this.state.input.fee)}
                                                            onChange={e => {
                                                                let rawValue = e.target.value.replace(/,/g, "");
                                                                let numericValue = parseInt(rawValue, 10) || 0;

                                                                this.setState(prevState => ({
                                                                    input: {
                                                                        ...prevState.input,
                                                                        fee: numericValue < 0 ? 0 : numericValue,
                                                                    },
                                                                }));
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
                                                            value={new Intl.NumberFormat("en-US").format(this.state.input.bonus)}
                                                            onChange={e => {
                                                                let rawValue = e.target.value.replace(/,/g, "");
                                                                let numericValue = parseInt(rawValue, 10) || 0;

                                                                this.setState(prevState => ({
                                                                    input: {
                                                                        ...prevState.input,
                                                                        bonus: numericValue < 0 ? 0 : numericValue,
                                                                    },
                                                                }));
                                                            }}
                                                        />
                                                    </Col>
                                                </Row>
                                                <Row className="mb-4">
                                                    <Col sm={12} xs={12}>
                                                        <Label for="content">Nội dung chuyển khoản</Label>
                                                        <Input
                                                            type="text"
                                                            name="content"
                                                            id="content"
                                                            placeholder="Nhập nội dung"
                                                            value={input.content}
                                                            onChange={this.handleInputChange}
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
                                                        {this.state.input.isToggleOn && (
                                                            <Row className="mb-4">
                                                                <div>
                                                                    <Label>Trạng thái: &nbsp;</Label>
                                                                    <StatusBadge status={this.props.transaction.status} />
                                                                </div>
                                                            </Row>
                                                        )}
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
                                                            <Col sm={12} xs={12} style={{ position: "relative" }}>
                                                                <textarea
                                                                    rows={7}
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
                                                <Row>
                                                    <Col sm={6}></Col>
                                                    <Col sm={6} xs={12}>
                                                        <InputGroup>
                                                            <Input value={this.state.linkQr} placeholder="Link QR" disabled />
                                                            <CopyToClipboard text={this.state.linkQr}>
                                                                <Button color="primary">
                                                                    <FontAwesomeIcon icon={faCopy} />
                                                                </Button>
                                                            </CopyToClipboard>
                                                        </InputGroup>
                                                    </Col>
                                                </Row>
                                                {this.state.isCreated && (
                                                    <>
                                                        <Row>
                                                            <div
                                                                style={{
                                                                    width: "100%",
                                                                    padding: this.state.isMobile ? "0" : "0 2em",
                                                                }}>
                                                                {this.props.transaction.decodeQr ? (
                                                                    <QRCodeImage
                                                                        data={{
                                                                            bankCode: this.props.transaction?.bankId.bankCode,
                                                                            amount: this.props.transaction?.totalAmount,
                                                                            content: `${this.props.transaction?.content} ${this.props.transaction?.checkCode}`,
                                                                            checkCode: this.props.transaction?.checkCode,
                                                                            mode: "full",
                                                                        }}
                                                                        style={{
                                                                            width: "100%",
                                                                            height: "100%",
                                                                            padding: this.state.isMobile ? "0" : "0 3rem",
                                                                        }}
                                                                    />
                                                                ) : (
                                                                    <img
                                                                        src={this.state.linkQr}
                                                                        alt=""
                                                                        style={{
                                                                            width: "100%",
                                                                            height: "100%",
                                                                        }}
                                                                        onClick={this.copyImageToClipboard}></img>
                                                                )}
                                                            </div>

                                                            {!this.props.transaction.decodeQr && (
                                                                <>
                                                                    <div
                                                                        style={{
                                                                            display: "flex",
                                                                            justifyContent: "center",
                                                                            alignItems: "center",
                                                                            height: "100%",
                                                                            width: "100%",
                                                                        }}>
                                                                        <Button color="link" onClick={this.copyImageToClipboard}>
                                                                            <FontAwesomeIcon icon={faCopy} color="#545cd8" size="lg" />
                                                                        </Button>
                                                                    </div>

                                                                    {this.state.imageCopied ? (
                                                                        <div
                                                                            className="text-center"
                                                                            style={{
                                                                                width: "100%",
                                                                            }}>
                                                                            <FormText color="success">Image has been copied.</FormText>
                                                                        </div>
                                                                    ) : null}
                                                                </>
                                                            )}
                                                        </Row>
                                                        {this.state.input.isToggleOn && (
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
                                                                    * Nếu tên hoặc avatar khác so với trên nhóm chat thì phải bấm ↻ để cập nhật lại dữ
                                                                    liệu mới nhất của người dùng
                                                                </p>
                                                            </>
                                                        )}
                                                    </>
                                                )}
                                            </Col>
                                        </Row>

                                        <Row>
                                            <div className="btn-actions-pane-right">
                                                <div>
                                                    {this.state.isCreated ? (
                                                        <>
                                                            {this.state.input.isToggleOn && (
                                                                <>
                                                                    <div
                                                                        style={{
                                                                            display: "inline-block",
                                                                        }}>
                                                                        <Button
                                                                            className="btn me-2 mt-2 btn-secondary"
                                                                            style={{ width: 120 }}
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
                                                                            style={{ width: 120 }}
                                                                            onClick={this.handleSave}
                                                                            disabled={this.state.loading}>
                                                                            Lưu khách hàng
                                                                        </Button>
                                                                    </div>
                                                                </>
                                                            )}
                                                            <div style={{ display: "inline-block" }}>
                                                                <Button
                                                                    className="btn-wide me-2 mt-2 btn-dashed w-100"
                                                                    color="primary"
                                                                    disabled={this.state.loading}
                                                                    onClick={this.handleRecreate}>
                                                                    {this.state.loading ? "Đang tạo..." : "Tạo lại QR"}
                                                                </Button>
                                                            </div>
                                                        </>
                                                    ) : (
                                                        <Button
                                                            className="btn-wide me-2 mt-2 btn-dashed w-100"
                                                            color="primary"
                                                            onClick={this.handleSubmit}
                                                            disabled={this.state.loading}>
                                                            {this.state.loading ? "Đang tạo..." : "Tạo QR"}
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
    transaction: state.transactions.transaction || {
        _id: "",
        amount: 0,
        bankId: null,
        bonus: 0,
        boxId: "",
        content: "",
        fee: "",
        status: 1,
        messengerId: "",
        linkQr: "",
        totalAmount: "",
        typeFee: "",
        createdAt: "",
        updatedAt: "",
        decodeQr: "",
        checkCode: "",
    },
    loading: state.transactions.loading || false,
    bankAccounts: state.user.user.permission_bank || [],
});

const mapDispatchToProps = {
    setTransaction,
};

export default connect(mapStateToProps, mapDispatchToProps)(CreateTransaction);
