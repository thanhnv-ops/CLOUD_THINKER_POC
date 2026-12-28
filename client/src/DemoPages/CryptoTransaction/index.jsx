import React, { Component, Fragment } from "react";

import AppHeader from "../../Layout/AppHeader";
import { connect } from "react-redux";

import { getCryptoTransactionById } from "../../reducers/cryptoTransactionSlice";
import { fetchBankAccounts } from "../../services/bankAccountService";

import { withRouter } from "../../utils/withRouter";
import { fetchCryptoFee } from "../../services/cryptoFeeService";

const typeFee = [
    { name: "Bên mua chịu phí", value: "buyer" },
    { name: "Bên bán chịu phí", value: "seller" },
    { name: "Chia đôi", value: "split" },
    { name: "Miễn phí", value: "free" },
];

class CryptoTransaction extends Component {
    constructor(props) {
        super(props);
        this.state = {
            isMobile: window.innerWidth < 768,
            value: [],
            bankAccounts: [],
            fee: [],
            textCopy: this.props.cryptoTransaction.bankId
                ? `${this.props.cryptoTransaction.bankId.bankAccount} tại ${this.props.cryptoTransaction.bankId.bankName} - ${
                      this.props.cryptoTransaction.bankId.bankAccountName
                  }\nSố tiền: ${new Intl.NumberFormat("en-US").format(this.props.cryptoTransaction.amount)} vnd\nPhí: ${new Intl.NumberFormat(
                      "en-US"
                  ).format(this.props.cryptoTransaction.fee)} vnd\nNội dung: ${this.props.cryptoTransaction.content}`
                : "",
            copied: false,
            input: {
                amount: this.props.cryptoTransaction.amount ? this.props.cryptoTransaction.amount : "",
                bankCode: this.props.cryptoTransaction.bankId ? this.props.cryptoTransaction.bankId.bankCode : "",
                bonus: this.props.cryptoTransaction.bonus,
                content: this.props.cryptoTransaction.content,
                fee: this.props.cryptoTransaction.fee ? this.props.cryptoTransaction.fee : "",
                messengerId: this.props.cryptoTransaction.messengerId,
                typeFee: this.props.cryptoTransaction.typeFee,
                isToggleOn: true,
            },
            linkQr: this.props.cryptoTransaction.linkQr,
        };
        this.handleClick = this.handleClick.bind(this);
    }

    componentDidMount() {
        window.addEventListener("resize", this.updateScreenSize);
        const { id } = this.props.params;

        this.getCryptoTransactionById(id);
    }

    getCryptoTransactionById = async id => {
        await this.props.getCryptoTransactionById(id);
        if (this.props.cryptoTransaction.boxId) {
            window.location.href = `/crypto-box/${this.props.cryptoTransaction.boxId}`;
        }
    };

    componentWillUnmount() {
        window.removeEventListener("resize", this.updateScreenSize);
    }

    updateScreenSize = () => {
        this.setState({ isMobile: window.innerWidth < 768 });
    };

    componentDidUpdate(prevProps) {
        if (prevProps.cryptoTransaction !== this.props.cryptoTransaction) {
            this.setState(prevState => ({
                input: {
                    ...prevState.input,
                    amount: this.props.cryptoTransaction.amount ? this.props.cryptoTransaction.amount : "",
                    bankId: this.props.cryptoTransaction.bankId ? this.props.cryptoTransaction.bankId._id : "",
                    bonus: this.props.cryptoTransaction.bonus,
                    content: this.props.cryptoTransaction.content,
                    fee: this.props.cryptoTransaction.fee ? this.props.cryptoTransaction.fee : "",
                    messengerId: this.props.cryptoTransaction.messengerId,
                    typeFee: this.props.cryptoTransaction.typeFee,
                },
            }));
            this.setState({
                linkQr: this.props.cryptoTransaction.linkQr,
                textCopy: this.props.cryptoTransaction.bankId
                    ? `${this.props.cryptoTransaction.bankId.bankAccount} tại ${this.props.cryptoTransaction.bankId.bankName} - ${
                          this.props.cryptoTransaction.bankId.bankAccountName
                      }\nSố tiền: ${new Intl.NumberFormat("en-US").format(this.props.cryptoTransaction.amount)} vnd\nPhí: ${new Intl.NumberFormat(
                          "en-US"
                      ).format(this.props.cryptoTransaction.fee)} vnd\nNội dung: ${this.props.cryptoTransaction.content}`
                    : "",
            });
        }
    }

    getBankAccounts = async () => {
        const data = await fetchBankAccounts();
        this.setState({
            bankAccounts: data.data,
        });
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
                amount: value,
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

    render() {
        return (
            <Fragment>
                <AppHeader />
            </Fragment>
        );
    }
}

const mapStateToProps = state => ({
    cryptoTransaction: state.cryptoTransaction.cryptoTransaction || {
        _id: "",
        amount: 0,
        bankId: null,
        bonus: 0,
        boxId: "",
        content: "",
        fee: "",
        messengerId: "",
        linkQr: "",
        totalAmount: "",
        typeFee: "",
        createdAt: "",
        updatedAt: "",
    },
    loading: state.cryptoTransaction.loading || false,
});

const mapDispatchToProps = {
    getCryptoTransactionById,
};

export default connect(mapStateToProps, mapDispatchToProps)(withRouter(CryptoTransaction));
