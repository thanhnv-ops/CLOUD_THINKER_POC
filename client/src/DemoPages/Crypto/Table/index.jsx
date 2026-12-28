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

import { Component } from "react";
import { connect } from "react-redux";
import Loader from "react-loaders";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPen, faPlus, faTrash } from "@fortawesome/free-solid-svg-icons";
import SweetAlert from "react-bootstrap-sweetalert";
import { createCrypto, deleteCrypto, fetchCrypto, updateCrypto } from "../../../services/cryptoServce";
import ToggleStatus from "./ToggleStatus";

class CryptoTable extends Component {
    constructor(props) {
        super(props);
        this.state = {
            loading: false,
            createLoading: false,
            createModal: false,
            deleteModal: false,
            updateModal: false,
            cryptoId: null,
            crypto: [],
            alert: false,
            errorMsg: "",
            name: "",
            selectedCrypto: null,
            input: {
                platform: "",
                wallet: "",
            },
            update: {
                platform: "",
                wallet: "",
            },
        };

        this.toggleCreate = this.toggleCreate.bind(this);
        this.toggleUpdate = this.toggleUpdate.bind(this);
        this.toggleDelete = this.toggleDelete.bind(this);
    }

    componentDidMount() {
        this.getCryptos();
    }

    getCryptos = async () => {
        this.setState({ loading: true });
        const res = await fetchCrypto();
        this.setState({ crypto: res.data, loading: false });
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

    toggleDelete() {
        this.setState({
            deleteModal: !this.state.deleteModal,
        });
    }

    handleSubmit = async e => {
        try {
            e.preventDefault();
            this.setState({ createLoading: true });
            await createCrypto(this.state.input);
            this.setState({ createLoading: false });
            this.toggleCreate();
            this.setState({
                input: {
                    platform: "",
                    wallet: "",
                },
            });
            this.getCryptos();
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
            this.setState({ createLoading: true });
            await updateCrypto(this.state.cryptoId, this.state.update);
            this.setState({ createLoading: false });
            this.toggleUpdate();
            this.getCryptos();
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
            this.setState({ createLoading: false });
            this.toggleUpdate();
        }
    };

    handleDelete = async e => {
        try {
            e.preventDefault();
            this.setState({ createLoading: true });
            await deleteCrypto(this.state.cryptoId);
            this.setState({ createLoading: false });
            this.getCryptos();
            this.toggleDelete();
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
            });
            this.setState({ createLoading: false });
            this.toggleDelete();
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
                                style={{
                                    minWidth: "max-content",
                                    textTransform: "none",
                                }}
                                onClick={this.toggleCreate}>
                                <FontAwesomeIcon icon={faPlus}></FontAwesomeIcon>
                            </Button>
                            <Modal isOpen={this.state.createModal} toggle={this.toggleCreate} className="modal-lg" style={{ marginTop: "10rem" }}>
                                <ModalHeader toggle={this.toggleCreate}>Thêm ví</ModalHeader>
                                <ModalBody className="p-4" onKeyDown={e => e.key === "Enter" && !this.state.createLoading && this.handleSubmit(e)}>
                                    <Row className="mb-4">
                                        <Col md={3}>
                                            <Label>Sàn</Label>
                                        </Col>
                                        <Col md={9}>
                                            <Input
                                                type="text"
                                                name="platform"
                                                value={this.state.input.platform}
                                                onChange={e => {
                                                    this.setState(prevState => ({
                                                        input: {
                                                            ...prevState.input,
                                                            platform: e.target.value,
                                                        },
                                                    }));
                                                }}
                                                required
                                            />
                                        </Col>
                                    </Row>
                                    <Row className="mb-4">
                                        <Col md={3}>
                                            <Label>Ví</Label>
                                        </Col>
                                        <Col md={9}>
                                            <textarea
                                                rows={4}
                                                className="form-control"
                                                value={this.state.input.wallet}
                                                onChange={e => {
                                                    this.setState(prevState => ({
                                                        input: {
                                                            ...prevState.input,
                                                            wallet: e.target.value,
                                                        },
                                                    }));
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
                        </CardHeader>
                        <Table responsive hover striped borderless className="align-middle mb-0">
                            <thead>
                                <tr>
                                    <th className="text-center">ID</th>
                                    <th className="text-center">Sàn</th>
                                    <th className="text-center">Ví</th>
                                    <th className="text-center">Trạng thái</th>
                                    <th className="text-center">#</th>
                                </tr>
                            </thead>
                            <tbody>
                                {this.state.crypto.map(item => (
                                    <tr>
                                        <td className="text-center text-muted">{item._id.slice(-8)}</td>
                                        <td className="text-center text-muted">{item.platform}</td>
                                        <td className="text-center text-muted">{item.wallet}</td>
                                        <td className="text-center text-muted">
                                            <ToggleStatus id={item._id} status={item.status} />
                                        </td>
                                        <td className="text-center text-muted">
                                            <button
                                                className="btn btn-sm btn-info me-1 mb-1"
                                                title="Chỉnh sửa"
                                                onClick={() => {
                                                    this.setState({
                                                        cryptoId: item._id,
                                                        update: {
                                                            platform: item.platform,
                                                            wallet: item.wallet,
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
                                                    this.setState({
                                                        cryptoId: item._id,
                                                        selectedCrypto: {
                                                            platform: item.platform,
                                                            wallet: item.wallet,
                                                        },
                                                    });
                                                    this.toggleDelete();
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
                            </Row>
                        </CardFooter>
                    </>
                )}
                <Modal isOpen={this.state.updateModal} toggle={this.toggleUpdate} className="modal-lg" style={{ marginTop: "10rem" }}>
                    <ModalHeader toggle={this.toggleUpdate}>Cập nhật ví</ModalHeader>
                    <ModalBody className="p-4" onKeyDown={e => e.key === "Enter" && !this.state.createLoading && this.handleUpdate(e)}>
                        <Row className="mb-4">
                            <Col md={3}>
                                <Label>Tên</Label>
                            </Col>
                            <Col md={9}>
                                <Input
                                    type="text"
                                    name="platform"
                                    value={this.state.update.platform}
                                    onChange={e => {
                                        this.setState(prevState => ({
                                            update: {
                                                ...prevState.update,
                                                platform: e.target.value,
                                            },
                                        }));
                                    }}
                                    required
                                />
                            </Col>
                        </Row>
                        <Row className="mb-4">
                            <Col md={3}>
                                <Label>Wallet</Label>
                            </Col>
                            <Col md={9}>
                                <textarea
                                    rows={4}
                                    className="form-control"
                                    value={this.state.update.wallet}
                                    onChange={e => {
                                        this.setState(prevState => ({
                                            update: {
                                                ...prevState.update,
                                                wallet: e.target.value,
                                            },
                                        }));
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
                <Modal isOpen={this.state.deleteModal} toggle={this.toggleDelete} className={this.props.className}>
                    <ModalHeader toggle={this.toggleDelete}>
                        <span style={{ fontWeight: "bold" }}>Xác nhận xóa ví</span>
                    </ModalHeader>
                    <ModalBody>
                        Sàn: {this.state.selectedCrypto?.platform} <br />
                        Ví: {this.state.selectedCrypto?.wallet}
                    </ModalBody>

                    <ModalFooter>
                        <Button color="link" onClick={this.toggleDelete}>
                            Cancel
                        </Button>
                        <Button color="danger" onClick={this.handleDelete} disabled={this.state.loading}>
                            {this.state.loading ? "Đang xóa..." : "Xóa"}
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

export default connect(mapStateToProps, mapDispatchToProps)(CryptoTable);
