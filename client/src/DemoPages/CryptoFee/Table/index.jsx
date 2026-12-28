import {
    Button,
    Card,
    CardFooter,
    CardHeader,
    Col,
    Input,
    Label,
    Modal,
    ModalBody,
    ModalFooter,
    ModalHeader,
    Pagination,
    PaginationItem,
    PaginationLink,
    Row,
    Table,
} from "reactstrap";

import React, { Component } from "react";
import { connect } from "react-redux";
import Loader from "react-loaders";
import { Combobox } from "react-widgets/cjs";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPen, faPlus, faTrash } from "@fortawesome/free-solid-svg-icons";
import SweetAlert from "react-bootstrap-sweetalert";
import { createCryptoFee, deleteCryptoFee, fetchCryptoFee, updateCryptoFee } from "../../../services/cryptoFeeService";
import cx from "classnames";
import { fetchSetting, toggleCryptoFeeSetting } from "../../../services/settingService";

class CryptoFeeTable extends Component {
    constructor(props) {
        super(props);
        this.state = {
            loading: false,
            createLoading: false,
            createModal: false,
            updateModal: false,
            cryptoFeeId: null,
            cryptoFees: [],
            alert: false,
            errorMsg: "",
            name: "",
            feeSetting: {
                amount: 0,
                isOn: false,
            },
            input: {
                min: 0,
                max: 0,
                feeDefault: 0,
            },
            update: {
                min: 0,
                max: 0,
                feeDefault: 0,
            },
        };

        this.toggleCreate = this.toggleCreate.bind(this);
        this.toggleUpdate = this.toggleUpdate.bind(this);
        this.handleClick = this.handleClick.bind(this);
    }

    componentDidMount() {
        this.getCryptoFees();
        this.getSetting();
    }

    handleClick = () => {
        this.setState(prevState => ({
            feeSetting: {
                ...prevState.feeSetting,
                isOn: !prevState.feeSetting.isOn,
            },
        }));
        this.handleToggle();
    };

    handleToggle = async () => {
        await toggleCryptoFeeSetting({ amount: this.state.feeSetting.amount });
        await this.getCryptoFees();
        await this.getSetting();
    };

    getCryptoFees = async () => {
        this.setState({ loading: true });
        const res = await fetchCryptoFee();
        this.setState({ cryptoFees: res.data, loading: false });
    };

    getSetting = async () => {
        const res = await fetchSetting();
        this.setState({ feeSetting: res.data.cryptoFee });
    };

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

    handleSubmit = async e => {
        try {
            e.preventDefault();
            this.setState({ createLoading: true });
            await createCryptoFee(this.state.input);
            this.setState({ createLoading: false });
            this.toggleCreate();
            this.setState({
                input: {
                    min: "0",
                    max: "0",
                    feeDefault: "0",
                },
            });
            this.getCryptoFees();
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
            this.setState({ createLoading: false });
            this.toggleCreate();
        }
    };

    handleUpdate = async e => {
        try {
            e.preventDefault();
            console.log(this.state.update);
            this.setState({ createLoading: true });
            await updateCryptoFee(this.state.cryptoFeeId, this.state.update);
            this.setState({ createLoading: false });
            this.toggleUpdate();
            this.getCryptoFees();
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
            this.setState({ createLoading: false });
            this.toggleUpdate();
        }
    };

    handleDelete = async (e, id) => {
        try {
            e.preventDefault();
            this.setState({ createLoading: true });
            await deleteCryptoFee(id);
            this.setState({ createLoading: false });
            this.getCryptoFees();
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
            this.setState({ createLoading: false });
        }
    };

    render() {
        return (
            <Card className="main-card mb-3">
                {this.state.loading ? (
                    <div className="loader-wrapper d-flex justify-content-center align-items-center w-100 mt-5">
                        <Loader type="ball-spin-fade-loader" />
                    </div>
                ) : (
                    <>
                        <CardHeader className="mt-2">
                            <Button
                                color="info"
                                className="me-1 al-min-width-max-content"
                                style={{ minWidth: "max-content", textTransform: "none" }}
                                onClick={this.toggleCreate}>
                                <FontAwesomeIcon icon={faPlus}></FontAwesomeIcon>
                            </Button>
                            <Modal isOpen={this.state.createModal} toggle={this.toggleCreate} className="modal-lg" style={{ marginTop: "10rem" }}>
                                <ModalHeader toggle={this.toggleCreate}>Thêm phí</ModalHeader>
                                <ModalBody className="p-4" onKeyDown={e => e.key === "Enter" && !this.state.createLoading && this.handleSubmit(e)}>
                                    <Row className="mb-4">
                                        <Col md={3}>
                                            <Label>Số tiền min</Label>
                                        </Col>
                                        <Col md={9}>
                                            <Input
                                                type="text"
                                                name="min"
                                                value={this.state.input.min}
                                                onChange={e => {
                                                    let rawValue = e.target.value.replace(/,/g, "");
                                                    if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
                                                        const numericValue = parseFloat(rawValue) || 0;
                                                        const newValue = rawValue.endsWith(".") ? rawValue : numericValue < 0 ? 0 : numericValue;
                                                        this.setState(prevState => ({
                                                            input: {
                                                                ...prevState.input,
                                                                min: newValue,
                                                            },
                                                        }));
                                                    }
                                                }}
                                                required
                                            />
                                        </Col>
                                    </Row>
                                    <Row className="mb-4">
                                        <Col md={3}>
                                            <Label>Số tiền max</Label>
                                        </Col>
                                        <Col md={9}>
                                            <Input
                                                type="text"
                                                name="max"
                                                value={this.state.input.max}
                                                onChange={e => {
                                                    let rawValue = e.target.value.replace(/,/g, "");
                                                    if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
                                                        const numericValue = parseFloat(rawValue) || 0;
                                                        const newValue = rawValue.endsWith(".") ? rawValue : numericValue < 0 ? 0 : numericValue;
                                                        this.setState(prevState => ({
                                                            input: {
                                                                ...prevState.input,
                                                                max: newValue,
                                                            },
                                                        }));
                                                    }
                                                }}
                                                required
                                            />
                                        </Col>
                                    </Row>
                                    <Row className="mb-4">
                                        <Col md={3}>
                                            <Label>Phí</Label>
                                        </Col>
                                        <Col md={9}>
                                            <Input
                                                type="text"
                                                name="feeDefault"
                                                value={this.state.input.feeDefault}
                                                onChange={e => {
                                                    let rawValue = e.target.value.replace(/,/g, "");
                                                    if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
                                                        const numericValue = parseFloat(rawValue) || 0;
                                                        const newValue = rawValue.endsWith(".") ? rawValue : numericValue < 0 ? 0 : numericValue;
                                                        this.setState(prevState => ({
                                                            input: {
                                                                ...prevState.input,
                                                                feeDefault: newValue,
                                                            },
                                                        }));
                                                    }
                                                }}
                                                required
                                            />
                                        </Col>
                                    </Row>
                                </ModalBody>
                                <ModalFooter>
                                    <Button color="link" onClick={this.toggleCreate}>
                                        Hủy
                                    </Button>
                                    <Button color="primary" disabled={this.state.createLoading} onClick={this.handleSubmit}>
                                        {this.state.createLoading ? "Đang tạo..." : "Tạo"}
                                    </Button>{" "}
                                </ModalFooter>
                            </Modal>
                            <div className="btn-actions-pane-right">
                                <div className="d-flex align-items-center">
                                    <Label className="me-3 mb-0" style={{ fontWeight: "normal" }}>
                                        <span className="fw-bold text-danger">Ngày lễ</span> ?
                                    </Label>

                                    <div className="switch has-switch me-3" data-on-label="ON" data-off-label="OFF" onClick={this.handleClick}>
                                        <div
                                            className={cx("switch-animate", {
                                                "switch-on": this.state.feeSetting.isOn,
                                                "switch-off": !this.state.feeSetting.isOn,
                                            })}>
                                            <input type="checkbox" />
                                            <span className="switch-left bg-info">ON</span>
                                            <label>&nbsp;</label>
                                            <span className="switch-right bg-info">OFF</span>
                                        </div>
                                    </div>

                                    <div style={{ width: "150px" }}>
                                        <Input
                                            type="text"
                                            name="amount"
                                            className="form-control"
                                            value={this.state.feeSetting.amount}
                                            onChange={e => {
                                                let rawValue = e.target.value.replace(/,/g, "");
                                                let numericValue = parseInt(rawValue, 10) || 0;
                                                this.setState(prevState => ({
                                                    feeSetting: {
                                                        ...prevState.feeSetting,
                                                        amount: numericValue < 0 ? 0 : numericValue,
                                                    },
                                                }));
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </CardHeader>
                        <Table responsive hover striped borderless className="align-middle mb-0">
                            <thead>
                                <tr>
                                    <th className="text-center">ID</th>
                                    <th className="text-center">Min</th>
                                    <th className="text-center">Max</th>
                                    <th className="text-center">Phí</th>
                                    <th className="text-center">#</th>
                                </tr>
                            </thead>
                            <tbody>
                                {this.state.cryptoFees.map(item => (
                                    <tr>
                                        <td className="text-center text-muted">{item._id.slice(-8)}</td>
                                        <td className="text-center text-muted">{item.min}</td>
                                        <td className="text-center text-muted">{item.max}</td>
                                        <td className="text-center text-muted">{item.feeDefault}</td>
                                        <td className="text-center text-muted">
                                            <button
                                                className="btn btn-sm btn-info me-1 mb-1"
                                                title="Chỉnh sửa"
                                                onClick={() => {
                                                    this.setState({
                                                        cryptoFeeId: item._id,
                                                        update: {
                                                            min: item.min,
                                                            max: item.max,
                                                            feeDefault: item.feeDefault,
                                                        },
                                                    });
                                                    this.toggleUpdate();
                                                }}>
                                                <FontAwesomeIcon icon={faPen} color="#fff" size="3xs" />
                                            </button>
                                            <button
                                                className="btn btn-sm btn-danger me-1 mb-1"
                                                title="Xóa"
                                                onClick={e => {
                                                    this.handleDelete(e, item._id);
                                                }}>
                                                <FontAwesomeIcon icon={faTrash} color="#fff" size="3xs" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                        <CardFooter className="d-block text-center">
                            <Row className="mt-2">
                                <Col md={11}>
                                    <Pagination aria-label="Page navigation">
                                        <PaginationItem active>
                                            <PaginationLink>{1}</PaginationLink>
                                        </PaginationItem>
                                    </Pagination>
                                </Col>
                                <Col md={1}>
                                    <Combobox data={[10, 20, 30, 50, 100]} defaultValue={[10]} />
                                </Col>
                            </Row>
                        </CardFooter>
                    </>
                )}
                <Modal isOpen={this.state.updateModal} toggle={this.toggleUpdate} className="modal-lg" style={{ marginTop: "10rem" }}>
                    <ModalHeader toggle={this.toggleUpdate}>Cập nhật phí</ModalHeader>
                    <ModalBody className="p-4" onKeyDown={e => e.key === "Enter" && !this.state.createLoading && this.handleUpdate(e)}>
                        <Row className="mb-4">
                            <Col md={3}>
                                <Label>Số tiền min</Label>
                            </Col>
                            <Col md={9}>
                                <Input
                                    type="text"
                                    name="min"
                                    value={this.state.update.min}
                                    onChange={e => {
                                        let rawValue = e.target.value.replace(/,/g, "");
                                        if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
                                            const numericValue = parseFloat(rawValue) || 0;
                                            const newValue = rawValue.endsWith(".") ? rawValue : numericValue < 0 ? 0 : numericValue;
                                            this.setState(prevState => ({
                                                update: {
                                                    ...prevState.input,
                                                    min: newValue,
                                                },
                                            }));
                                        }
                                    }}
                                    required
                                />
                            </Col>
                        </Row>
                        <Row className="mb-4">
                            <Col md={3}>
                                <Label>Số tiền max</Label>
                            </Col>
                            <Col md={9}>
                                <Input
                                    type="text"
                                    name="max"
                                    value={this.state.update.max}
                                    onChange={e => {
                                        let rawValue = e.target.value.replace(/,/g, "");
                                        if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
                                            const numericValue = parseFloat(rawValue) || 0;
                                            const newValue = rawValue.endsWith(".") ? rawValue : numericValue < 0 ? 0 : numericValue;
                                            this.setState(prevState => ({
                                                update: {
                                                    ...prevState.input,
                                                    max: newValue,
                                                },
                                            }));
                                        }
                                    }}
                                    required
                                />
                            </Col>
                        </Row>
                        <Row className="mb-4">
                            <Col md={3}>
                                <Label>Phí</Label>
                            </Col>
                            <Col md={9}>
                                <Input
                                    type="text"
                                    name="feeDefault"
                                    value={this.state.update.feeDefault}
                                    onChange={e => {
                                        let rawValue = e.target.value.replace(/,/g, "");
                                        if (rawValue === "" || /^\d*\.?\d*$/.test(rawValue)) {
                                            const numericValue = parseFloat(rawValue) || 0;
                                            const newValue = rawValue.endsWith(".") ? rawValue : numericValue < 0 ? 0 : numericValue;
                                            this.setState(prevState => ({
                                                update: {
                                                    ...prevState.input,
                                                    feeDefault: newValue,
                                                },
                                            }));
                                        }
                                    }}
                                    required
                                />
                            </Col>
                        </Row>
                    </ModalBody>
                    <ModalFooter>
                        <Button color="link" onClick={this.toggleUpdate}>
                            Hủy
                        </Button>
                        <Button color="primary" disabled={this.state.createLoading} onClick={this.handleUpdate}>
                            {this.state.createLoading ? "Đang cập nhật..." : "Cập nhật"}
                        </Button>{" "}
                    </ModalFooter>
                </Modal>

                <SweetAlert title={this.state.errorMsg} show={this.state.alert} type="error" onConfirm={() => this.setState({ alert: false })} />
            </Card>
        );
    }
}

const mapStateToProps = state => ({});

const mapDispatchToProps = {};

export default connect(mapStateToProps, mapDispatchToProps)(CryptoFeeTable);
