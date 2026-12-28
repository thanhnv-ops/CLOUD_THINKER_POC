import { useEffect, useState, Fragment } from "react";
import Select from "react-select";
import { useDispatch, useSelector } from "react-redux";
import { DatePicker } from "react-widgets/cjs";
import PerfectScrollbar from "react-perfect-scrollbar";
import {
    Alert,
    Button,
    Card,
    CardBody,
    CardHeader,
    Col,
    Input,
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
import { getWorkdayByDate, getWorkdayByDateNoLoad, setStatus } from "../../../reducers/workdaySlice";
import { useCallback } from "react";
import { fetchStaffsWithQuery } from "../../../services/staffService";
import SweetAlert from "react-bootstrap-sweetalert";
import { startWorkdayService } from "../../../services/workdayService";
import { Tooltip as ReactTooltip } from "react-tooltip";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { SERVER_URL } from "../../../services/url";
import { faArrowRight, faInfoCircle, faPlus } from "@fortawesome/free-solid-svg-icons";
import { createHandoverService } from "../../../services/handoverService";
import { getShiftById } from "../../../reducers/shiftSlice";
import Loader from "react-loaders";

const options = {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
};

const WorkdayComponent = ({ isMobile }) => {
    const [date, setDate] = useState(new Date());
    const workday = useSelector(state => state.workday.workday);
    const status = useSelector(state => state.workday.status);
    const shift = useSelector(state => state.shift.shift);
    const [startModal, setStartModal] = useState(false);
    const [qrModal, setQrModal] = useState(false);
    const [createModal, setCreateModal] = useState(false);
    const [createHandoverModal, setCreateHandoverModal] = useState(false);
    const [loading, setLoading] = useState(false);
    const [shiftCreate, setShiftCreate] = useState(null);
    const [active, setActive] = useState(false);
    const [fromShiftId, setFromShiftId] = useState("");
    const [time, setTime] = useState("");
    const [amount, setAmount] = useState(0);
    const [stkId, setStkId] = useState("");
    const [error, setError] = useState({
        status: false,
        message: "",
    });
    const [staffs, setStaffs] = useState([]);
    const [startInput, setStartInput] = useState({
        staffId: "",
        amount: 0,
        stkId: "",
    });
    const [handover, setHandover] = useState(null);
    const user = useSelector(state => state.user.user);
    const workdayLoading = useSelector(state => state.workday.loading);
    const dispatch = useDispatch();
    const [stks, setStks] = useState([]);

    const getStaffs = useCallback(async () => {
        try {
            const data = await fetchStaffsWithQuery({
                permission: "create-bill",
            });
            const staffss = data.data.filter(staff => staff.stks && staff.stks.length > 0);
            setStaffs(staffss);
        } catch (e) {
            console.log(e);
        }
    }, []);

    useEffect(() => {
        getStaffs();
    }, [getStaffs]);

    useEffect(() => {
        if (!status) {
            dispatch(
                getWorkdayByDate({
                    date: new Intl.DateTimeFormat("en-GB", options).format(date),
                })
            );
        } else {
            const [day, month, year] = workday.date.split("/");
            setDate(new Date(`${year}-${month}-${day}T00:00:00`));
            dispatch(setStatus());
        }
    }, [dispatch, date]);

    const toggleStartModal = () => {
        setStks([]);
        setStartModal(!startModal);
    };

    const toggleQrModal = () => {
        setQrModal(!qrModal);
    };

    const toggleCreateModal = () => {
        setCreateModal(!createModal);
    };

    const toggleCreateHandoverModal = () => {
        setCreateHandoverModal(!createHandoverModal);
    };

    const startWorkday = async () => {
        try {
            setLoading(true);
            const response = await startWorkdayService(startInput);
            if (response.status) {
                dispatch(
                    getWorkdayByDateNoLoad({
                        date: new Intl.DateTimeFormat("en-GB", options).format(date),
                    })
                );
                setHandover(response.data.handover);
                setStartModal(false);
                setQrModal(true);
            }
            setLoading(false);
        } catch (e) {
            setStartModal(false);
            setLoading(false);
            setError({
                status: true,
                message: e,
            });
        }
    };

    const createHandover = async () => {
        try {
            setLoading(true);
            let response = await createHandoverService({
                amount,
                handoverType: "start",
                stkId,
            });

            dispatch(
                getWorkdayByDateNoLoad({
                    date: workday?.date,
                })
            );
            dispatch(getShiftById(shift._id));
            setCreateModal(false);
            setAmount(0);
            setStkId("");
            setStks([]);
            setHandover(response.data);
            setQrModal(true);
            setLoading(false);
        } catch (e) {
            setCreateModal(false);
            setLoading(false);
            setError({
                status: true,
                message: e,
            });
        }
    };

    const handleClick = shift => {
        const activeShift = workday.shifts.find(s => s.status === "active");
        setFromShiftId(shift._id);
        if (activeShift) {
            setActive(true);
            setShiftCreate(activeShift);
            const stkss = staffs.find(staff => staff._id === activeShift.staffId._id).stks;
            setStks(stkss);
        } else {
            setActive(false);
            const admin = staffs.find(s => s._id === "67bfedd19a7ee1fad78f1ea7");
            setShiftCreate({
                staffId: {
                    name_staff: admin.name_staff,
                },
            });
            const stkss = staffs.find(staff => staff.is_admin === 1).stks;
            setStks(stkss);
        }
        setAmount(shift.amount);
        toggleCreateHandoverModal();
    };

    const handleCreateHandover = async () => {
        try {
            setLoading(true);
            let response = null;
            if (active) {
                response = await createHandoverService({
                    amount,
                    handoverType: "active",
                    fromShiftId,
                    stkId,
                });
            } else {
                response = await createHandoverService({
                    amount,
                    handoverType: "end",
                    fromShiftId,
                    stkId,
                });
            }

            dispatch(
                getWorkdayByDateNoLoad({
                    date: workday?.date,
                })
            );
            dispatch(getShiftById(shift._id));
            setCreateHandoverModal(false);
            setAmount(0);
            setStkId("");
            setStks([]);
            setHandover(response.data);
            setQrModal(true);
            setLoading(false);
        } catch (e) {
            setCreateHandoverModal(false);
            setLoading(false);
            setError({
                status: true,
                message: e,
            });
        }
    };

    const startAmount = workday
        ? workday.handovers.filter(h => h.handoverType === "start" && h.status === "complete").reduce((sum, h) => sum + h.amount, 0)
        : 0;

    const addAmount = workday
        ? workday.shifts.reduce((total, shift) => {
              const additionalSum = shift.additional.reduce((sum, item) => {
                  const value = item.amount || 0;
                  return sum + (item.costType === "positive" ? -value : value);
              }, 0);
              return total + additionalSum;
          }, 0)
        : 0;

    const endAmount = workday
        ? workday.handovers.filter(h => h.handoverType === "end" && h.status === "complete").reduce((sum, h) => sum + h.amount, 0)
        : 0;

    const leftAmount = startAmount + addAmount - endAmount - workday?.crmAmount;

    return (
        <Card className="mb-3">
            {workdayLoading ? (
                <div className="loader-wrapper d-flex justify-content-center align-items-center w-100 mt-5">
                    <Loader type="ball-spin-fade-loader" />
                </div>
            ) : (
                <>
                    <CardHeader className="card-header-tab" style={{ justifyContent: "space-between" }}>
                        <div className="card-header-title font-size-lg text-capitalize fw-normal">
                            Ngày làm việc {workday ? workday.date : new Intl.DateTimeFormat("en-GB", options).format(date)}
                        </div>
                        <div className="d-inline-block">
                            <Fragment>
                                <div className="d-inline-block m-2">
                                    <DatePicker
                                        value={date}
                                        onChange={date => setDate(date)}
                                        format="DD-MM-YYYY"
                                        max={new Date()}
                                        valueDisplayFormat={{ dateStyle: "medium" }}
                                    />
                                </div>
                            </Fragment>
                        </div>
                    </CardHeader>
                    <CardBody className="p-0 pb-2">
                        {new Intl.DateTimeFormat("en-GB", options).format(date) === new Intl.DateTimeFormat("en-GB", options).format(new Date()) &&
                        !workday &&
                        user.is_admin === 1 ? (
                            <>
                                <Alert color="danger">
                                    <div className="d-flex justify-content-between">
                                        <h5 className="mb-0">Hôm nay chưa bắt đầu ngày làm việc!!!</h5>
                                        <Button color="danger" size="md" onClick={toggleStartModal}>
                                            Bắt đầu
                                        </Button>
                                    </div>
                                </Alert>
                                <div className="text-center text-muted p-4">
                                    <h3>Chưa có dữ liệu</h3>
                                </div>
                                <Modal isOpen={startModal} toggle={toggleStartModal} className="modal-lg" style={{ marginTop: "10rem" }}>
                                    <ModalHeader toggle={toggleStartModal}>
                                        Bắt đầu ngày làm việc {new Intl.DateTimeFormat("en-GB", options).format(date)}
                                    </ModalHeader>
                                    <ModalBody className="p-4" onKeyDown={e => e.key === "Enter" && !loading && startWorkday()}>
                                        <Row className="mb-4">
                                            <Col md={3}>
                                                <Label>Nhân viên phụ trách ca</Label>
                                            </Col>
                                            <Col md={9}>
                                                <Select
                                                    value={
                                                        staffs
                                                            .map(staff => ({ value: staff._id, label: staff.name_staff }))
                                                            .find(option => option.value === startInput.staffId) || null
                                                    }
                                                    onChange={selected => {
                                                        setStartInput({
                                                            ...startInput,
                                                            staffId: selected.value,
                                                            stkId: "",
                                                        });
                                                        const stkss = staffs.find(staff => staff._id === selected.value).stks;
                                                        setStks(stkss);
                                                    }}
                                                    options={staffs.map(staff => ({
                                                        value: staff._id,
                                                        label: staff.name_staff,
                                                    }))}
                                                    placeholder="Chọn nhân viên"
                                                    required
                                                />
                                            </Col>
                                        </Row>
                                        <Row className="mb-4">
                                            <Col md={3}>
                                                <Label>Chọn số tài khoản chuyển tiền</Label>
                                            </Col>
                                            <Col md={9}>
                                                <Select
                                                    value={
                                                        stks
                                                            .map(stk => ({ value: stk._id, label: `${stk.bankId.bankName} - ${stk.stk}` }))
                                                            .find(option => option.value === startInput.stkId) || null
                                                    }
                                                    onChange={selected => {
                                                        setStartInput({
                                                            ...startInput,
                                                            stkId: selected.value,
                                                        });
                                                    }}
                                                    options={stks.map(stk => ({
                                                        value: stk._id,
                                                        label: `${stk.bankId.bankName} - ${stk.stk}`,
                                                    }))}
                                                    placeholder="Chọn số tài khoản"
                                                    required
                                                />
                                            </Col>
                                        </Row>
                                        <Row className="mb-4">
                                            <Col md={3}>
                                                <Label>Tiền bàn giao</Label>
                                            </Col>
                                            <Col md={9}>
                                                <Input
                                                    type="text"
                                                    name="amount"
                                                    value={new Intl.NumberFormat("en-US").format(startInput.amount)}
                                                    onChange={e => {
                                                        let rawValue = e.target.value.replace(/,/g, "");
                                                        let numericValue = parseInt(rawValue, 10) || 0;

                                                        setStartInput({
                                                            ...startInput,
                                                            amount: numericValue,
                                                        });
                                                    }}
                                                />
                                            </Col>
                                        </Row>
                                    </ModalBody>
                                    <ModalFooter>
                                        <Button color="link" onClick={toggleStartModal}>
                                            Hủy
                                        </Button>
                                        <Button color="primary" disabled={loading} onClick={startWorkday}>
                                            {loading ? "Đang bắt đầu..." : "Bắt đầu"}
                                        </Button>{" "}
                                    </ModalFooter>
                                </Modal>
                            </>
                        ) : (
                            <>
                                {workday ? (
                                    <>
                                        <ListGroup className="rm-list-borders rm-list-borders-scroll" flush>
                                            <ListGroupItem style={{ padding: "0.5rem 1rem" }}>
                                                <div className="widget-content p-0">
                                                    <div className="widget-content-outer">
                                                        <div className="widget-content-wrapper">
                                                            <div className="widget-content-left">
                                                                <div className="widget-heading">Tổng tiền bàn giao</div>
                                                            </div>
                                                            <div className="widget-content-right">
                                                                <div className="widget-numbers text-primary" style={{ fontSize: "1.5rem" }}>
                                                                    {new Intl.NumberFormat("en-US").format(startAmount)}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </ListGroupItem>
                                            <ListGroupItem style={{ padding: "0.5rem 1rem" }}>
                                                <div className="widget-content p-0">
                                                    <div className="widget-content-outer">
                                                        <div className="widget-content-wrapper">
                                                            <div className="widget-content-left">
                                                                <div className="widget-heading">Tổng tiền bank GDTG</div>
                                                            </div>
                                                            <div className="widget-content-right">
                                                                <div className="widget-numbers text-info" style={{ fontSize: "1.5rem" }}>
                                                                    -{new Intl.NumberFormat("en-US").format(workday?.crmAmount || 0)}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </ListGroupItem>
                                            <ListGroupItem style={{ padding: "0.5rem 1rem" }}>
                                                <div className="widget-content p-0">
                                                    <div className="widget-content-outer">
                                                        <div className="widget-content-wrapper">
                                                            <div className="widget-content-left">
                                                                <div className="widget-heading">Tổng tiền phát sinh</div>
                                                            </div>
                                                            <div className="widget-content-right">
                                                                <div className="widget-numbers text-warning" style={{ fontSize: "1.5rem" }}>
                                                                    {new Intl.NumberFormat("en-US").format(addAmount)}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </ListGroupItem>
                                            <ListGroupItem style={{ padding: "0.5rem 1rem" }}>
                                                <div className="widget-content p-0">
                                                    <div className="widget-content-outer">
                                                        <div className="widget-content-wrapper">
                                                            <div className="widget-content-left">
                                                                <div className="widget-heading">Tiền bank lại cho admin</div>
                                                            </div>
                                                            <div className="widget-content-right">
                                                                <div className="widget-numbers text-danger" style={{ fontSize: "1.5rem" }}>
                                                                    -{new Intl.NumberFormat("en-US").format(endAmount)}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </ListGroupItem>
                                            <ListGroupItem style={{ padding: "0.5rem 1rem" }}>
                                                <div className="widget-content p-0">
                                                    <div className="widget-content-outer">
                                                        <div className="widget-content-wrapper">
                                                            <div className="widget-content-left">
                                                                <div className="widget-heading">Tiền bàn giao còn lại trong ngày</div>
                                                            </div>
                                                            <div className="widget-content-right">
                                                                <div className="widget-numbers text-success" style={{ fontSize: "1.5rem" }}>
                                                                    {new Intl.NumberFormat("en-US").format(leftAmount)}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </ListGroupItem>
                                        </ListGroup>
                                        <div className="scroll-area-md">
                                            <PerfectScrollbar>
                                                <Table responsive hover striped bordered className="align-middle mb-0">
                                                    <thead>
                                                        <tr>
                                                            <th className="text-center">Thời gian</th>
                                                            <th className="text-center">Tiền trong ca</th>
                                                            <th className="text-center">Nhân viên</th>
                                                            <th className="text-center">Trạng thái</th>
                                                            <th className="text-center">#</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {workday?.shifts.map((shift, index) => {
                                                            const start = new Date(shift.start);
                                                            start.setHours(start.getUTCHours() + 7);
                                                            const startHours = String(start.getHours()).padStart(2, "0");
                                                            const startMinutes = String(start.getMinutes()).padStart(2, "0");
                                                            const startSeconds = String(start.getSeconds()).padStart(2, "0");
                                                            let end = new Date();
                                                            if (shift.status !== "active") {
                                                                end = new Date(shift.end);
                                                            }
                                                            end.setHours(end.getUTCHours() + 7);
                                                            const endHours = String(end.getHours()).padStart(2, "0");
                                                            const endMinutes = String(end.getMinutes()).padStart(2, "0");
                                                            const endSeconds = String(end.getSeconds()).padStart(2, "0");

                                                            let badgeClass = "";
                                                            let badgeText = "";
                                                            switch (shift.status) {
                                                                case "active":
                                                                    badgeClass = "bg-primary";
                                                                    badgeText = "đang hoạt động";
                                                                    break;
                                                                case "partial":
                                                                    badgeClass = "bg-warning";
                                                                    badgeText = "Hoàn thành 1 phần";
                                                                    break;
                                                                case "complete":
                                                                    badgeClass = "bg-success";
                                                                    badgeText = "Hoàn thành";
                                                                    break;
                                                                default:
                                                                    badgeClass = "bg-light";
                                                                    badgeText = "Chưa xác định";
                                                            }
                                                            return (
                                                                <tr key={index}>
                                                                    <td className="text-center">{`${startHours}:${startMinutes}:${startSeconds} - ${endHours}:${endMinutes}:${endSeconds}`}</td>
                                                                    <td className="text-center">
                                                                        {new Intl.NumberFormat("en-US").format(shift.amount)}
                                                                    </td>
                                                                    <td className="text-center">
                                                                        <img
                                                                            className="rounded-circle"
                                                                            data-tooltip-id="my-tooltip"
                                                                            data-tooltip-content={shift.staffId.name_staff}
                                                                            src={`${SERVER_URL}${
                                                                                shift.staffId.avatar
                                                                                    ? shift.staffId.avatar
                                                                                    : "/images/avatars/avatar.jpg"
                                                                            }`}
                                                                            alt={shift.staffId.name_staff}
                                                                            style={{ width: 40, height: 40, objectFit: "cover" }}
                                                                        />
                                                                    </td>
                                                                    <td className="text-center">
                                                                        <span className={`badge ${badgeClass}`}>{badgeText}</span>
                                                                    </td>
                                                                    <td className="text-center">
                                                                        {user.is_admin === 1 && shift.status !== "complete" && (
                                                                            <>
                                                                                <button
                                                                                    className="btn btn-sm btn-primary me-1 mb-1"
                                                                                    data-tooltip-id="my-tooltip"
                                                                                    data-tooltip-content="Thêm bàn giao cho ca"
                                                                                    onClick={() => {
                                                                                        setShiftCreate(shift);
                                                                                        setTime(
                                                                                            `${startHours}:${startMinutes}:${startSeconds} - ${endHours}:${endMinutes}:${endSeconds}`
                                                                                        );
                                                                                        toggleCreateModal();
                                                                                        const stkss = staffs.find(
                                                                                            staff => staff._id === shift.staffId._id
                                                                                        ).stks;
                                                                                        setStks(stkss);
                                                                                    }}>
                                                                                    <FontAwesomeIcon icon={faPlus} size="3xs" />
                                                                                </button>
                                                                            </>
                                                                        )}
                                                                        {user._id === shift.staffId._id && shift.status === "partial" && (
                                                                            <>
                                                                                <button
                                                                                    className="btn btn-sm btn-info me-1 mb-1"
                                                                                    data-tooltip-id="my-tooltip"
                                                                                    data-tooltip-content="Bàn giao tiền còn lại trong ca"
                                                                                    onClick={() => handleClick(shift)}>
                                                                                    <FontAwesomeIcon icon={faArrowRight} size="3xs" />
                                                                                </button>
                                                                            </>
                                                                        )}
                                                                        <button
                                                                            className="btn btn-sm btn-light me-1 mb-1"
                                                                            data-tooltip-id="my-tooltip"
                                                                            data-tooltip-content="Xem chi tiết ca"
                                                                            onClick={() => {
                                                                                dispatch(getShiftById(shift._id));
                                                                            }}>
                                                                            <FontAwesomeIcon icon={faInfoCircle} color="#000" size="3xs" />
                                                                        </button>
                                                                    </td>
                                                                </tr>
                                                            );
                                                        })}
                                                    </tbody>
                                                </Table>
                                            </PerfectScrollbar>
                                        </div>
                                    </>
                                ) : (
                                    <div className="text-center text-muted p-4">
                                        <h3>Chưa có dữ liệu</h3>
                                    </div>
                                )}
                            </>
                        )}
                        <Modal isOpen={qrModal} toggle={toggleQrModal} className="modal-lg">
                            <ModalHeader toggle={toggleQrModal}>Quét QR để chuyển tiền bàn giao</ModalHeader>
                            <ModalBody className="p-3">
                                <Row>
                                    <Col xs={6}>
                                        <Label>Người chuyển</Label>
                                        <Input type="text" name="from" value={handover?.from.name_staff} disabled />
                                    </Col>
                                    <Col xs={6}>
                                        <Label>Người nhận</Label>
                                        <Input type="text" name="to" value={handover?.to.name_staff} disabled />
                                    </Col>
                                </Row>
                                <Row>
                                    <div
                                        style={{
                                            padding: isMobile ? "0 1rem" : "0 5rem",
                                        }}>
                                        <img
                                            src={`https://img.vietqr.io/image/${handover?.stkId.bankId.binBank}-${handover?.stkId.stk}-nCr4dtn.png?amount=${handover?.amount}&addInfo=${handover?.content}&accountName=`}
                                            alt=""
                                            style={{
                                                width: "100%",
                                                height: "auto",
                                            }}
                                        />
                                    </div>
                                </Row>
                            </ModalBody>
                        </Modal>
                        <Modal isOpen={createModal} toggle={toggleCreateModal} className="modal-lg" style={{ marginTop: "10rem" }}>
                            <ModalHeader toggle={toggleCreateModal}>Tạo bàn giao</ModalHeader>
                            <ModalBody className="p-3" onKeyDown={e => e.key === "Enter" && !loading && createHandover()}>
                                <Row>
                                    <Col lg={1} md={2} xs={3} className="mb-4">
                                        <Label>Đến ca</Label>
                                    </Col>
                                    <Col lg={5} md={4} xs={9} className="mb-4">
                                        <Input type="text" value={`${time} (${workday?.date})`} disabled />
                                    </Col>
                                    <Col lg={1} md={2} xs={3}>
                                        <Label>Nhân viên</Label>
                                    </Col>
                                    <Col lg={5} md={4} xs={9} className="mb-4">
                                        <Input type="text" value={shiftCreate?.staffId.name_staff} disabled />
                                    </Col>
                                </Row>
                                <Row className="mb-4">
                                    <Col md={3}>
                                        <Label>Chọn số tài khoản chuyển tiền</Label>
                                    </Col>
                                    <Col md={9}>
                                        <Select
                                            value={
                                                stks
                                                    .map(stk => ({ value: stk._id, label: `${stk.bankId.bankName} - ${stk.stk}` }))
                                                    .find(option => option.value === stkId) || null
                                            }
                                            onChange={selected => {
                                                setStkId(selected.value);
                                            }}
                                            options={stks.map(stk => ({
                                                value: stk._id,
                                                label: `${stk.bankId.bankName} - ${stk.stk}`,
                                            }))}
                                            placeholder="Chọn số tài khoản"
                                            required
                                        />
                                    </Col>
                                </Row>
                                <Row className="mb-4">
                                    <Col md={3}>
                                        <Label>Tiền bàn giao</Label>
                                    </Col>
                                    <Col md={9}>
                                        <Input
                                            type="text"
                                            name="amount"
                                            value={new Intl.NumberFormat("en-US").format(amount)}
                                            onChange={e => {
                                                let rawValue = e.target.value.replace(/,/g, "");
                                                let numericValue = parseInt(rawValue, 10) || 0;

                                                setAmount(numericValue);
                                            }}
                                        />
                                    </Col>
                                </Row>
                            </ModalBody>
                            <ModalFooter>
                                <Button color="secondary" onClick={toggleCreateModal}>
                                    Hủy
                                </Button>
                                <Button color="primary" disabled={!amount || loading} onClick={createHandover}>
                                    {loading ? "Đang tạo..." : "Tạo"}
                                </Button>
                            </ModalFooter>
                        </Modal>
                        <Modal isOpen={createHandoverModal} toggle={toggleCreateHandoverModal} className="modal-lg" style={{ marginTop: "10rem" }}>
                            <ModalHeader toggle={toggleCreateHandoverModal}>Tạo bàn giao</ModalHeader>
                            <ModalBody className="p-3" onKeyDown={e => e.key === "Enter" && !loading && handleCreateHandover()}>
                                <Row>
                                    {active ? (
                                        <>
                                            <Col lg={1} md={2} xs={3} className="mb-4">
                                                <Label>Đến ca</Label>
                                            </Col>
                                            <Col lg={5} md={4} xs={9} className="mb-4">
                                                <Input type="text" value={`${time} (${workday?.date})`} disabled />
                                            </Col>
                                            <Col lg={1} md={2} xs={3}>
                                                <Label>Nhân viên</Label>
                                            </Col>
                                            <Col lg={5} md={4} xs={9} className="mb-4">
                                                <Input type="text" value={shiftCreate?.staffId.name_staff} disabled />
                                            </Col>
                                        </>
                                    ) : (
                                        <>
                                            <Col lg={3} md={3} xs={3}>
                                                <Label>Nhân viên</Label>
                                            </Col>
                                            <Col lg={9} md={9} xs={9} className="mb-4">
                                                <Input type="text" value={shiftCreate?.staffId.name_staff} disabled />
                                            </Col>
                                        </>
                                    )}
                                </Row>
                                <Row className="mb-4">
                                    <Col md={3}>
                                        <Label>Chọn số tài khoản chuyển tiền</Label>
                                    </Col>
                                    <Col md={9}>
                                        <Select
                                            value={
                                                stks
                                                    .map(stk => ({ value: stk._id, label: `${stk.bankId.bankName} - ${stk.stk}` }))
                                                    .find(option => option.value === stkId) || null
                                            }
                                            onChange={selected => {
                                                setStkId(selected.value);
                                            }}
                                            options={stks.map(stk => ({
                                                value: stk._id,
                                                label: `${stk.bankId.bankName} - ${stk.stk}`,
                                            }))}
                                            placeholder="Chọn số tài khoản"
                                            required
                                        />
                                    </Col>
                                </Row>
                                <Row className="mb-4">
                                    <Col xs={3}>
                                        <Label>Tiền bàn giao</Label>
                                    </Col>
                                    <Col xs={9}>
                                        <Input
                                            type="text"
                                            name="amount"
                                            value={new Intl.NumberFormat("en-US").format(amount)}
                                            onChange={e => {
                                                let rawValue = e.target.value.replace(/,/g, "");
                                                let numericValue = parseInt(rawValue, 10) || 0;

                                                setAmount(numericValue);
                                            }}
                                        />
                                    </Col>
                                </Row>
                            </ModalBody>
                            <ModalFooter>
                                <Button color="secondary" onClick={toggleCreateHandoverModal}>
                                    Hủy
                                </Button>
                                <Button color="primary" disabled={!amount || loading} onClick={handleCreateHandover}>
                                    {loading ? "Đang tạo..." : "Tạo"}
                                </Button>
                            </ModalFooter>
                        </Modal>
                    </CardBody>
                </>
            )}
            <SweetAlert title={error.message} show={error.status} type="error" onConfirm={() => setError({ status: false })} />
            <ReactTooltip id="my-tooltip" place="bottom" />
        </Card>
    );
};

export default WorkdayComponent;
