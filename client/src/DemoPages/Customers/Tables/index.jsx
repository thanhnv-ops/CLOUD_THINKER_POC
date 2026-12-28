import {
    Button,
    Card,
    CardFooter,
    CardHeader,
    Col,
    Input,
    InputGroup,
    Label,
    ListGroup,
    ListGroupItem,
    Modal,
    ModalBody,
    ModalFooter,
    ModalHeader,
    Row,
    Table,
} from "reactstrap";
import cx from "classnames";

import { CKEditor } from "ckeditor4-react";

import React, { Component } from "react";
import { connect } from "react-redux";
import Loader from "react-loaders";
import { Combobox } from "react-widgets/cjs";
import SweetAlert from "react-bootstrap-sweetalert";
import { findColorByValue } from "../../Tag/Tables";
import Select from "react-select";
import { fetchTags } from "../../../services/tagService";
import ToggleWhitelist from "./ToggleWhitelist";
import ToggleBlacklist from "./ToggleBlacklist";
import { getCustomers, getCustomersNoLoad, setFilters } from "../../../reducers/customerSlice";
import PaginationTable from "../../Transactions/Tables/PaginationTable";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faInfoCircle, faSpinner, faTrashAlt } from "@fortawesome/free-solid-svg-icons";
import { IoIosRefresh } from "react-icons/io";
import { library } from "@fortawesome/fontawesome-svg-core";
import { fab } from "@fortawesome/free-brands-svg-icons";
import PerfectScrollbar from "react-perfect-scrollbar";
import { getFBInfo } from "../../../services/boxService";
import { transformTags } from "../../Box";
import { updateCustomer, updateTagCustomer } from "../../../services/customerService";
import { SERVER_URL } from "../../../services/url";
import AvatarImage from "../../../components/Image";
import { checkUID } from "../../../services/getInfoService";
import CreatableSelect from "react-select/creatable";

const customSelectStyles = {
    control: base => ({
        ...base,
        minHeight: 38,
    }),
};

library.add(fab, faSpinner);

const DropdownIndicator = () => null;
const ClearIndicator = () => null;
const IndicatorSeparator = () => null;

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

class CustomerTable extends Component {
    constructor(props) {
        super(props);
        this.state = {
            loading: false,
            createModal: false,
            addModal: false,
            customerId: null,
            customers: [],
            customer: null,
            permissions: [],
            alert: false,
            errorMsg: "",
            tags: [],
            modal: false,
            note: "",
            internalNote: "",
            input: {
                phone: [],
                tags: [],
                description: "",
                notes: [],
                internalNotes: [],
                whitelist: false,
                blacklist: false,
            },
            update: {
                tags: [],
                facebookIds: "",
            },
            facebookId: "",
        };

        this.toggleCreate = this.toggleCreate.bind(this);
        this.toggle = this.toggle.bind(this);
        this.toggleAdd = this.toggleAdd.bind(this);
        this.handleClickWhitelist = this.handleClickWhitelist.bind(this);
        this.handleClickBlacklist = this.handleClickBlacklist.bind(this);
    }

    componentDidMount() {
        this.props.getCustomers(this.props.filters);
        this.getTags();
    }

    componentDidUpdate(prevProps) {
        if (prevProps.filters.page !== this.props.filters.page) {
            this.props.getCustomers(this.props.filters);
        }
        if (prevProps.filters.limit !== this.props.filters.limit) {
            this.props.getCustomers(this.props.filters);
        }
    }

    toggle() {
        this.setState({
            modal: !this.state.modal,
        });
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

    toggleCreate() {
        this.setState({
            createModal: !this.state.createModal,
        });
    }

    toggleAdd() {
        this.setState({
            addModal: !this.state.addModal,
        });
    }

    handleClickWhitelist = () => {
        this.setState({
            input: {
                ...this.state.input,
                whitelist: !this.state.input.whitelist,
            },
        });
    };

    handleClickBlacklist = () => {
        this.setState({
            input: {
                ...this.state.input,
                blacklist: !this.state.input.blacklist,
            },
        });
    };

    getFB = async id => {
        try {
            this.setState({ loading: true });

            if (id) {
                const data = await getFBInfo(id);
                this.setState({ customer: data.data });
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

    addFB = async id => {
        try {
            this.setState({ loading: true });

            if (id) {
                const data = await getFBInfo(id);
                this.setState({ customer: data.data });
            }

            this.setState({ loading: false, addModal: false });
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
                loading: false,
                addModal: false,
            });
        }
        await this.props.getCustomers(this.props.filters);
    };

    handleSubmit = async () => {
        try {
            this.setState({ loading: true });
            await updateTagCustomer(this.state.update);
            this.props.getCustomersNoLoad(this.props.filters);
            this.setState({ loading: false });
        } catch (error) {
            this.setState({
                loading: false,
            });
        }
    };

    handleUpdate = async () => {
        try {
            this.setState({ loading: true });
            const res = await updateCustomer(this.state.customerId, this.state.input);
            this.setState({
                customer: res.data,
                customerId: res.data._id,
                input: {
                    phone: res.data.phone ? res.data.phone : [],
                    tags: transformTags(res.data.tags),
                    description: res.data.description ? res.data.description : "",
                    notes: res.data.notes && res.data.notes.length > 0 ? res.data.notes : [],
                    internalNotes: res.data.internalNotes && res.data.internalNotes.length > 0 ? res.data.internalNotes : [],
                    whitelist: res.data.whiteList,
                    blacklist: res.data.blackList,
                },
                loading: false,
            });
            this.props.getCustomersNoLoad(this.props.filters);
        } catch (error) {
            this.setState({
                alert: true,
                errorMsg: error,
                loading: false,
                update: {
                    tags: [],
                    facebookIds: "",
                },
            });
            this.toggle();
        }
    };

    handleAddNote = async () => {
        this.setState(prevState => ({
            note: "",
            input: {
                ...prevState.input,
                notes: [...prevState.input.notes, this.state.note],
            },
        }));
    };

    handleDeleteNote = async note => {
        this.setState(prevState => ({
            input: {
                ...prevState.input,
                notes: prevState.input.notes.filter(item => item !== note),
            },
        }));
    };

    handleAddInternalNote = async () => {
        if (!this.state.internalNote) return;
        this.setState(prevState => ({
            internalNote: "",
            input: {
                ...prevState.input,
                internalNotes: [...prevState.input.internalNotes, this.state.internalNote],
            },
        }));
    };

    handleDeleteInternalNote = async note => {
        this.setState(prevState => ({
            input: {
                ...prevState.input,
                internalNotes: prevState.input.internalNotes.filter(item => item !== note),
            },
        }));
    };

    handleIdChange = async e => {
        this.setState({ facebookId: e.target.value });
        try {
            const { value } = e.target;
            console.log(value);
            if (value.startsWith("https")) {
                this.setState({ loading: true });
                const data = await checkUID({ link: value });
                if (data.data.id) {
                    this.setState({ facebookId: data.data.id });
                }
                this.setState({ loading: false });
            }
        } catch (error) {
            console.log(error);
            this.setState({ loading: false });
        }
    };

    render() {
        const { customers, filters, loading } = this.props;
        return (
            <Card className="main-card mb-3">
                {loading ? (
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
                                Gắn tag
                            </Button>
                            <Button
                                color="primary"
                                className="me-1 al-min-width-max-content"
                                style={{ minWidth: "max-content", textTransform: "none" }}
                                onClick={this.toggleAdd}>
                                Thêm user
                            </Button>
                            <Modal isOpen={this.state.addModal} toggle={this.toggleAdd} className={this.props.className}>
                                <ModalHeader toggle={this.toggleCancel}>
                                    <span style={{ fontWeight: "bold" }}>Thêm Facebook User</span>
                                </ModalHeader>
                                <ModalBody onKeyDown={e => e.key === "Enter" && !this.state.loading && this.addFB(this.state.facebookId)}>
                                    <Input
                                        type="text"
                                        name="facebookId"
                                        id="facebookId"
                                        value={this.state.facebookId}
                                        placeholder="Nhập facebook ID hoặc link"
                                        onChange={this.handleIdChange}
                                    />
                                </ModalBody>
                                <ModalFooter>
                                    <Button color="link" onClick={this.toggleAdd}>
                                        Cancel
                                    </Button>
                                    <Button color="primary" onClick={() => this.addFB(this.state.facebookId)} disabled={this.state.loading}>
                                        {this.state.loading ? "Đang thêm..." : "Thêm"}
                                    </Button>{" "}
                                </ModalFooter>
                            </Modal>
                            <Modal isOpen={this.state.createModal} toggle={this.toggleCreate} className="modal-lg" style={{ marginTop: "10rem" }}>
                                <ModalHeader toggle={this.toggleCreate}>Gắn tag</ModalHeader>
                                <ModalBody className="p-4" onKeyDown={e => e.key === "Enter" && !this.state.loading && this.handleSubmit(e)}>
                                    <Row className="mb-4">
                                        <Col md={3}>
                                            <Label>Tags</Label>
                                        </Col>
                                        <Col md={9}>
                                            <Select
                                                isMulti
                                                options={this.state.tags}
                                                styles={customStyles}
                                                value={this.state.update.tags}
                                                onChange={value => {
                                                    this.setState(prevState => ({
                                                        update: { ...prevState.update, tags: value },
                                                    }));
                                                }}
                                                placeholder="Tags ..."
                                                components={{ DropdownIndicator, ClearIndicator, IndicatorSeparator }}
                                            />
                                        </Col>
                                    </Row>
                                    <Row className="mb-4">
                                        <Col md={3}>
                                            <Label>FB ID (ngăn cách bằng dấu xuống dòng)</Label>
                                        </Col>
                                        <Col md={9}>
                                            <textarea
                                                rows={5}
                                                className="form-control"
                                                value={this.state.update.facebookIds}
                                                onChange={e => {
                                                    this.setState(prevState => ({
                                                        update: { ...prevState.update, facebookIds: e.target.value },
                                                    }));
                                                }}
                                            />
                                        </Col>
                                    </Row>
                                </ModalBody>
                                <ModalFooter>
                                    <Button color="link" onClick={this.toggleCreate}>
                                        Hủy
                                    </Button>
                                    <Button color="primary" disabled={this.state.loading} onClick={this.handleSubmit}>
                                        {this.state.loading ? "Đang lưu..." : "Lưu"}
                                    </Button>{" "}
                                </ModalFooter>
                            </Modal>
                        </CardHeader>
                        <Table responsive hover striped borderless className="align-middle mb-0">
                            <thead>
                                <tr>
                                    <th className="text-center">Facebook ID</th>
                                    <th className="text-center">Avatar</th>
                                    <th className="text-center">Tên</th>
                                    {/* <th className="text-center">Số GD bên mua thành công</th>
                            <th className="text-center">Số GD bên mua hủy</th>
                            <th className="text-center">Số GD bên bán thành công</th>
                            <th className="text-center">Số GD bên bán hủy</th> */}
                                    <th className="text-center">Tags</th>
                                    <th className="text-center">White list</th>
                                    <th className="text-center">Black list</th>
                                    <th className="text-center">#</th>
                                </tr>
                            </thead>
                            <tbody>
                                {customers.docs.map(item => (
                                    <tr>
                                        <td className="text-center text-muted">{item.facebookId}</td>
                                        <td className="text-center">
                                            <a href={`https://www.facebook.com/${item.facebookId}`} target="_blank" rel="noreferrer">
                                                <AvatarImage
                                                    src={item.avatar ? item.avatar : `${SERVER_URL}/images/avatars/null_avatar.png`}
                                                    name={item.nameCustomer}
                                                    facebookId={item.facebookId}
                                                    size={38}
                                                />
                                            </a>
                                        </td>
                                        <td className="text-center text-muted">{item.nameCustomer}</td>
                                        {/* <td className="text-center text-muted">{item.buyerCount.success}</td>
                            <td className="text-center text-muted">{item.buyerCount.cancel}</td>
                            <td className="text-center text-muted">{item.sellerCount.success}</td>
                            <td className="text-center text-muted">{item.sellerCount.cancel}</td> */}
                                        <td className="text-center text-muted">
                                            {item.tags.map(tag => (
                                                <>
                                                    <span className={`badge`} style={{ backgroundColor: findColorByValue(tag.color) }}>
                                                        {tag.name}
                                                    </span>
                                                    &nbsp;
                                                </>
                                            ))}
                                        </td>
                                        <td className="text-center text-muted">
                                            <ToggleWhitelist id={item._id} status={item.whiteList} />
                                        </td>
                                        <td className="text-center text-muted">
                                            <ToggleBlacklist id={item._id} status={item.blackList} />
                                        </td>
                                        <td className="text-center">
                                            <button
                                                className="btn btn-sm btn-light me-1 mb-1"
                                                type="button"
                                                onClick={() => {
                                                    this.setState({
                                                        customer: item,
                                                        customerId: item._id,
                                                        input: {
                                                            phone: item.phone ? item.phone : [],
                                                            tags: transformTags(item.tags),
                                                            description: item.description ? item.description : "",
                                                            notes: item.notes && item.notes.length > 0 ? item.notes : [],
                                                            internalNotes:
                                                                item.internalNotes && item.internalNotes.length > 0 ? item.internalNotes : [],
                                                            whitelist: item.whiteList,
                                                            blacklist: item.blackList,
                                                        },
                                                    });
                                                    this.toggle();
                                                }}>
                                                <FontAwesomeIcon icon={faInfoCircle} color="#000" size="3xs" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                        <CardFooter className="d-block text-center">
                            <Row className="mt-2">
                                <Col md={11}>
                                    <PaginationTable
                                        totalPages={customers.totalPages}
                                        currentPage={customers.page}
                                        hasPrevPage={customers.hasPrevPage}
                                        hasNextPage={customers.hasNextPage}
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

                <Modal isOpen={this.state.modal} toggle={this.toggle} className="modal-xl">
                    <ModalHeader toggle={this.toggle}>Chi tiết user</ModalHeader>
                    <ModalBody>
                        <Row className="mb-3">
                            <Col sm={4} xs={12}>
                                <Label>Facebook ID</Label>
                                <InputGroup>
                                    <Input
                                        type="text"
                                        name="facebookId"
                                        id="facebookId"
                                        value={this.state.customer?.facebookId}
                                        disabled
                                        autoComplete="off"
                                    />
                                    <div className="input-group-text">
                                        <div
                                            role="button"
                                            disabled={this.state.loading}
                                            onClick={() => {
                                                this.state.customer && !this.state.loading && this.getFB(this.state.customer.facebookId);
                                            }}>
                                            {this.state.loading ? (
                                                <FontAwesomeIcon icon={["fas", "spinner"]} pulse fixedWidth color="#545cd8" size="lg" />
                                            ) : (
                                                <IoIosRefresh fontSize="18.7px" color="#545cd8" />
                                            )}
                                        </div>
                                    </div>
                                </InputGroup>
                            </Col>
                            <Col sm={4} xs={12}>
                                <Label>Tên</Label>
                                <InputGroup>
                                    <Input type="text" name="buyerName" id="buyerName" value={this.state.customer?.nameCustomer} disabled />
                                    <div className="input-group-text" style={{ padding: "0.1rem 0.44rem" }}>
                                        <a href={`https://www.facebook.com/${this.state.buyerSender?.facebookId}`} rel="noreferrer" target="_blank">
                                            <AvatarImage
                                                src={
                                                    this.state.customer && this.state.customer.avatar
                                                        ? this.state.customer.avatar
                                                        : "https://mayman.tathanhan.vn/images/avatars/null_avatar.png"
                                                }
                                                name={this.state.customer?.nameCustomer}
                                                facebookId={this.state.customer?.facebookId}
                                                size={29}
                                            />
                                        </a>
                                    </div>
                                </InputGroup>
                            </Col>
                            <Col sm={4} xs={12}>
                                <Label>SĐT</Label>
                                <CreatableSelect
                                    isMulti
                                    styles={customSelectStyles}
                                    placeholder="Nhập số điện thoại rồi Enter"
                                    value={this.state.input.phone.map(p => ({
                                        label: p,
                                        value: p,
                                    }))}
                                    onInputChange={value => {
                                        return value.replace(/[^0-9]/g, "");
                                    }}
                                    onChange={selected =>
                                        this.setState({
                                            input: {
                                                ...this.state.input,
                                                phone: selected ? selected.map(i => i.value) : [],
                                            },
                                        })
                                    }
                                    formatCreateLabel={input => `Thêm số: ${input}`}
                                    noOptionsMessage={() => "Nhập số rồi nhấn Enter"}
                                />
                            </Col>
                        </Row>
                        <Row>
                            <Col md={6}>
                                <Row className="mb-2">
                                    <Col xs={4}>
                                        <Label>Whitelist?</Label>
                                    </Col>
                                    <Col xs={6}>
                                        <div
                                            className="switch has-switch me-2"
                                            data-on-label="ON"
                                            data-off-label="OFF"
                                            onClick={this.handleClickWhitelist}>
                                            <div
                                                className={cx("switch-animate", {
                                                    "switch-on": this.state.input.whitelist,
                                                    "switch-off": !this.state.input.whitelist,
                                                })}>
                                                <input type="checkbox" />
                                                <span className="switch-left bg-success">ON</span>
                                                <label>&nbsp;</label>
                                                <span className="switch-right bg-success">OFF</span>
                                            </div>
                                        </div>
                                    </Col>
                                </Row>
                                <div className="mb-3">
                                    <CKEditor
                                        initData={this.state.input.description}
                                        onChange={e => {
                                            this.setState({
                                                input: {
                                                    ...this.state.input,
                                                    description: e.editor.getData(),
                                                },
                                            });
                                        }}
                                    />
                                </div>
                            </Col>
                            <Col md={6}>
                                <Row className="mb-2">
                                    <Col xs={4}>
                                        <Label>Blacklist?</Label>
                                    </Col>
                                    <Col xs={6}>
                                        <div
                                            className="switch has-switch me-2"
                                            data-on-label="ON"
                                            data-off-label="OFF"
                                            onClick={this.handleClickBlacklist}>
                                            <div
                                                className={cx("switch-animate", {
                                                    "switch-on": this.state.input.blacklist,
                                                    "switch-off": !this.state.input.blacklist,
                                                })}>
                                                <input type="checkbox" />
                                                <span className="switch-left bg-danger">ON</span>
                                                <label>&nbsp;</label>
                                                <span className="switch-right bg-danger">OFF</span>
                                            </div>
                                        </div>
                                    </Col>
                                </Row>
                                <InputGroup className="mb-2">
                                    <Input
                                        type="text"
                                        name="note"
                                        id="note"
                                        value={this.state.note}
                                        onChange={e => {
                                            this.setState({ note: e.target.value });
                                        }}
                                        onKeyDown={e => e.key === "Enter" && this.handleAddNote()}
                                    />
                                    <button className="input-group-text" onClick={this.handleAddNote}>
                                        <svg xmlns="http://www.w3.org/2000/svg" height={19} viewBox="0 0 56 56" width={19} fill="#545cd8">
                                            <path d="m47.7928 9.5547c-1.2187 0-2.0859.8437-2.0859 2.0625 0 .8438.0469 1.5938.0469 2.7187 0 8.6953-3 12.2344-11.625 12.2344h-16.1485l-5.7656.3516 7.8985-7.2422 5.2031-5.2969c.375-.375.5859-.914.5859-1.4766 0-1.1718-.914-2.0156-2.0625-2.0156-.5625 0-1.0547.1875-1.5234.6328l-15.586 15.5625c-.4687.4453-.7265 1.0078-.7265 1.5703 0 .586.2578 1.125.7265 1.5938l15.5157 15.4922c.539.4922 1.0312.7031 1.5937.7031 1.1485 0 2.0625-.8437 2.0625-2.0156 0-.5625-.2109-1.1016-.5859-1.5l-5.2031-5.2969-7.875-7.1953 5.7421.3281h16.3594c11.1328 0 15.6565-4.875 15.6565-16.2187 0-1.3828-.047-2.5313-.1877-3.2578-.2112-.9376-.7733-1.7344-2.0157-1.7344z" />
                                        </svg>
                                    </button>
                                </InputGroup>
                                <ListGroup>
                                    {this.state.input.notes.map((item, index) => {
                                        return (
                                            <ListGroupItem key={index}>
                                                <div className="todo-indicator bg-warning" />
                                                <div className="widget-content p-0">
                                                    <div className="widget-content-wrapper">
                                                        <div className="widget-content-left">
                                                            <div className="widget-heading">{item}</div>
                                                        </div>
                                                        <div className="widget-content-right">
                                                            <Button
                                                                className="border-0 btn-transition"
                                                                outline
                                                                color="danger"
                                                                onClick={() => {
                                                                    this.handleDeleteNote(item);
                                                                }}>
                                                                <FontAwesomeIcon icon={faTrashAlt} />
                                                            </Button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </ListGroupItem>
                                        );
                                    })}
                                </ListGroup>
                            </Col>
                        </Row>

                        <Row className="mb-3">
                            <Col md={6}>
                                <Row className="mb-3">
                                    <Label>Tags</Label>
                                    <Select
                                        isMulti
                                        options={this.state.tags}
                                        styles={customStyles}
                                        value={this.state.input.tags}
                                        onChange={value => {
                                            this.setState(prevState => ({
                                                input: { ...prevState.input, tags: value },
                                            }));
                                        }}
                                        placeholder="Tags ..."
                                        components={{ DropdownIndicator, ClearIndicator, IndicatorSeparator }}
                                    />
                                </Row>
                                <Row>
                                    <Col xs={4}>
                                        <Label className="text-success">Số GD bên mua thành công:</Label>
                                    </Col>
                                    <Col xs={2}>
                                        <p>{this.state.customer?.buyerCount?.success}</p>
                                    </Col>
                                    <Col xs={4}>
                                        <Label className="text-danger">Số GD bên mua hủy:</Label>
                                    </Col>
                                    <Col xs={2}>
                                        <p>{this.state.customer?.buyerCount?.cancel}</p>
                                    </Col>
                                </Row>
                                <Row className="mb-3">
                                    <Col xs={4}>
                                        <Label className="text-success">Số GD bên bán thành công:</Label>
                                    </Col>
                                    <Col xs={2}>
                                        <p>{this.state.customer?.sellerCount?.success}</p>
                                    </Col>
                                    <Col xs={4}>
                                        <Label className="text-danger">Số GD bên bán hủy:</Label>
                                    </Col>
                                    <Col xs={2}>
                                        <p>{this.state.customer?.sellerCount?.cancel}</p>
                                    </Col>
                                </Row>
                                <Label>Ghi chú nội bộ</Label>
                                <InputGroup className="mb-2">
                                    <Input
                                        type="text"
                                        name="internalNote"
                                        id="internalNote"
                                        value={this.state.internalNote}
                                        onChange={e => {
                                            this.setState({ internalNote: e.target.value });
                                        }}
                                        onKeyDown={e => e.key === "Enter" && this.handleAddInternalNote()}
                                    />
                                    <button className="input-group-text" onClick={this.handleAddInternalNote}>
                                        <svg xmlns="http://www.w3.org/2000/svg" height={19} viewBox="0 0 56 56" width={19} fill="#545cd8">
                                            <path d="m47.7928 9.5547c-1.2187 0-2.0859.8437-2.0859 2.0625 0 .8438.0469 1.5938.0469 2.7187 0 8.6953-3 12.2344-11.625 12.2344h-16.1485l-5.7656.3516 7.8985-7.2422 5.2031-5.2969c.375-.375.5859-.914.5859-1.4766 0-1.1718-.914-2.0156-2.0625-2.0156-.5625 0-1.0547.1875-1.5234.6328l-15.586 15.5625c-.4687.4453-.7265 1.0078-.7265 1.5703 0 .586.2578 1.125.7265 1.5938l15.5157 15.4922c.539.4922 1.0312.7031 1.5937.7031 1.1485 0 2.0625-.8437 2.0625-2.0156 0-.5625-.2109-1.1016-.5859-1.5l-5.2031-5.2969-7.875-7.1953 5.7421.3281h16.3594c11.1328 0 15.6565-4.875 15.6565-16.2187 0-1.3828-.047-2.5313-.1877-3.2578-.2112-.9376-.7733-1.7344-2.0157-1.7344z" />
                                        </svg>
                                    </button>
                                </InputGroup>
                                <ListGroup>
                                    {this.state.input.internalNotes?.map((item, index) => (
                                        <ListGroupItem key={index}>
                                            <div className="todo-indicator bg-warning" />
                                            <div className="widget-content p-0">
                                                <div className="widget-content-wrapper">
                                                    <div className="widget-content-left">
                                                        <div className="widget-heading">{item}</div>
                                                    </div>
                                                    <div className="widget-content-right">
                                                        <Button
                                                            className="border-0 btn-transition"
                                                            outline
                                                            color="danger"
                                                            onClick={() => {
                                                                this.handleDeleteInternalNote(item);
                                                            }}>
                                                            <FontAwesomeIcon icon={faTrashAlt} />
                                                        </Button>
                                                    </div>
                                                </div>
                                            </div>
                                        </ListGroupItem>
                                    ))}
                                </ListGroup>
                            </Col>
                            <Col md={6}>
                                <Label>Danh sách tài khoản ngân hàng</Label>
                                <div className="scroll-area-sm">
                                    <PerfectScrollbar>
                                        <ListGroup>
                                            {this.state.customer?.bankAccounts?.map(bankAccount => (
                                                <ListGroupItem key={bankAccount.id} style={{ padding: "0.25rem 0.5rem" }}>
                                                    <div className="widget-content p-0">
                                                        <div className="widget-content-wrapper">
                                                            <div className="widget-content-left">
                                                                <div className="widget-heading">{bankAccount.bankId?.bankName || ""}</div>
                                                                <div className="widget-subheading">{bankAccount.stk}</div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </ListGroupItem>
                                            ))}
                                        </ListGroup>
                                    </PerfectScrollbar>
                                </div>
                            </Col>
                        </Row>
                    </ModalBody>
                    <ModalFooter>
                        <Button color="link" onClick={this.toggle}>
                            Hủy
                        </Button>
                        <Button color="primary" onClick={this.handleUpdate} disabled={this.state.loading}>
                            {this.state.loading ? "Đang lưu..." : "Lưu"}
                        </Button>{" "}
                    </ModalFooter>
                </Modal>

                <SweetAlert title={this.state.errorMsg} show={this.state.alert} type="error" onConfirm={() => this.setState({ alert: false })} />
            </Card>
        );
    }
}

const mapStateToProps = state => ({
    customers: state.customer.customers,
    loading: state.customer.loading,
    filters: state.customer.filters,
});

const mapDispatchToProps = {
    getCustomers,
    getCustomersNoLoad,
    setFilters,
};

export default connect(mapStateToProps, mapDispatchToProps)(CustomerTable);
