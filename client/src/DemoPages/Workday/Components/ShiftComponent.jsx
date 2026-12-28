import { useEffect, useState, Fragment } from "react";
import Select from "react-select";
import { useDispatch, useSelector } from "react-redux";
import {
    Button,
    Card,
    CardBody,
    CardHeader,
    CardTitle,
    Col,
    Collapse,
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
import { useCallback } from "react";
import { fetchStaffsWithQuery } from "../../../services/staffService";
import SweetAlert from "react-bootstrap-sweetalert";
import { Tooltip as ReactTooltip } from "react-tooltip";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { SERVER_URL } from "../../../services/url";
import { faCheck, faMinus, faMoneyBill, faPen, faPlus, faTrashAlt, faUndoAlt } from "@fortawesome/free-solid-svg-icons";
import { getShiftById, getShiftByIdNoLoad, setShift } from "../../../reducers/shiftSlice";
import { addAdditionalService, cancelShiftService, deleteAdditionalService, startShiftService } from "../../../services/shiftService";
import { formatDate } from "../../Transactions/Tables/data";
import { cancelHandoverService, confirmHandoverService, rollbackHandoverService, updateHandoverService } from "../../../services/handoverService";
import { getWorkdayByDateNoLoad } from "../../../reducers/workdaySlice";
import { endWorkdayService } from "../../../services/workdayService";
import Loader from "react-loaders";

const ShiftComponent = ({ isMobile }) => {
    const shift = useSelector(state => state.shift.shift);
    const workday = useSelector(state => state.workday.workday);
    const [startModal, setStartModal] = useState(false);
    const [qrModal, setQrModal] = useState(false);
    const [updateModal, setUpdateModal] = useState(false);
    const [confirmModal, setConfirmModal] = useState(false);
    const [cancelModal, setCancelModal] = useState(false);
    const [undoModal, setUndoModal] = useState(false);
    const [cancelShiftModal, setCancelShiftModal] = useState(false);
    const [endModal, setEndModal] = useState(false);
    const [loading, setLoading] = useState(false);
    const [accordion, setAccordion] = useState([true, true]);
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
    const [confirmHandover, setConfirmHandover] = useState(null);
    const user = useSelector(state => state.user.user);
    const [additionalInput, setAdditionalInput] = useState({
        amount: 0,
        costType: "",
        note: "",
    });
    const [updateHandover, setUpdateHandover] = useState({
        amount: 0,
        stkId: null,
    });
    const [endInput, setEndInput] = useState({
        amount: 0,
        stkId: "",
    });
    const [stks, setStks] = useState([]);
    const workdayLoading = useSelector(state => state.workday.loading);
    const dispatch = useDispatch();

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
        if (workday && workday.shifts.length > 0) dispatch(getShiftById(workday.shifts[0]._id));
        else dispatch(setShift(null));
    }, [dispatch, workday]);

    const toggleStartModal = () => {
        setStartModal(!startModal);
    };

    const toggleQrModal = () => {
        setQrModal(!qrModal);
    };

    const toggleConfirmModal = () => {
        setConfirmModal(!confirmModal);
    };

    const toggleCancelModal = () => {
        setCancelModal(!cancelModal);
    };

    const toggleUndoModal = () => {
        setUndoModal(!undoModal);
    };

    const toggleCancelShiftModal = () => {
        setCancelShiftModal(!cancelShiftModal);
    };

    const toggleAccordion = tab => {
        const prevState = accordion;
        const state = prevState.map((x, index) => (tab === index ? !x : false));

        setAccordion(state);
    };

    const toggleUpdateModal = () => {
        setUpdateModal(!updateModal);
    };

    const toggleEndModal = () => {
        setEndModal(!endModal);
    };

    const startShift = async () => {
        try {
            setLoading(true);
            const response = await startShiftService(shift._id, startInput);
            dispatch(getShiftByIdNoLoad(shift._id));
            dispatch(
                getWorkdayByDateNoLoad({
                    date: workday.date,
                })
            );
            if (response.handover) {
                setHandover(response.handover);
                setQrModal(true);
            }
            setStartInput({
                staffId: "",
                amount: 0,
                stkId: "",
            });
            setStks([]);
            setStartModal(false);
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

    const endWorkday = async () => {
        try {
            setLoading(true);
            const response = await endWorkdayService(endInput);
            await dispatch(getShiftByIdNoLoad(shift._id));
            await dispatch(
                getWorkdayByDateNoLoad({
                    date: workday.date,
                })
            );
            if (response.handover) {
                setHandover(response.handover);
                setQrModal(true);
            }
            setEndInput({
                amount: 0,
                stkId: "",
            });
            setStks([]);
            setEndModal(false);
            setLoading(false);
        } catch (e) {
            setEndModal(false);
            setLoading(false);
            setError({
                status: true,
                message: e,
            });
        }
    };

    const addAdditional = async () => {
        try {
            setLoading(true);
            await addAdditionalService(shift._id, additionalInput);
            dispatch(getShiftByIdNoLoad(shift._id));
            dispatch(
                getWorkdayByDateNoLoad({
                    date: workday.date,
                })
            );
            setAdditionalInput({
                amount: 0,
                costType: "",
                note: "",
            });
            setLoading(false);
        } catch (e) {
            setLoading(false);
            setError({
                status: true,
                message: e,
            });
        }
    };

    const deleteAdditional = async id => {
        try {
            setLoading(true);
            await deleteAdditionalService(shift._id, { additionalId: id });
            dispatch(getShiftByIdNoLoad(shift._id));
            dispatch(
                getWorkdayByDateNoLoad({
                    date: workday.date,
                })
            );
            setLoading(false);
        } catch (e) {
            setLoading(false);
            setError({
                status: true,
                message: e,
            });
        }
    };

    const handleConfirmHandover = async id => {
        try {
            setLoading(true);
            await confirmHandoverService(id);
            dispatch(getShiftByIdNoLoad(shift._id));
            dispatch(
                getWorkdayByDateNoLoad({
                    date: workday.date,
                })
            );
            setConfirmHandover(null);
            setConfirmModal(false);
            setLoading(false);
        } catch (e) {
            setLoading(false);
            setConfirmModal(false);
            setError({
                status: true,
                message: e,
            });
        }
    };

    const handleUpdateHandover = async id => {
        try {
            setLoading(true);
            console.log(updateHandover);
            await updateHandoverService(id, { amount: updateHandover.amount, stkId: updateHandover.stkId._id });
            dispatch(getShiftByIdNoLoad(shift._id));
            dispatch(
                getWorkdayByDateNoLoad({
                    date: workday.date,
                })
            );
            setUpdateHandover({
                amount: 0,
                stkId: null,
            });
            setStks([]);
            setUpdateModal(false);
            setLoading(false);
        } catch (e) {
            setLoading(false);
            setUpdateModal(false);
            setError({
                status: true,
                message: e,
            });
        }
    };

    const handleCancelHandover = async id => {
        try {
            setLoading(true);
            await cancelHandoverService(id);
            dispatch(getShiftByIdNoLoad(shift._id));
            dispatch(
                getWorkdayByDateNoLoad({
                    date: workday.date,
                })
            );
            setCancelModal(false);
            setLoading(false);
        } catch (e) {
            console.log(e);
            setLoading(false);
            setCancelModal(false);
            setError({
                status: true,
                message: e,
            });
        }
    };

    const handleUndoHandover = async id => {
        try {
            setLoading(true);
            await rollbackHandoverService(id);
            dispatch(getShiftByIdNoLoad(shift._id));
            dispatch(
                getWorkdayByDateNoLoad({
                    date: workday.date,
                })
            );
            setUndoModal(false);
            setLoading(false);
        } catch (e) {
            console.log(e);
            setLoading(false);
            setUndoModal(false);
            setError({
                status: true,
                message: e,
            });
        }
    };

    const handleCancelShift = async () => {
        try {
            setLoading(true);
            await cancelShiftService(shift._id);
            dispatch(getShiftByIdNoLoad(shift._id));
            dispatch(
                getWorkdayByDateNoLoad({
                    date: workday.date,
                })
            );
            setCancelShiftModal(false);
            setLoading(false);
        } catch (e) {
            console.log(e);
            setLoading(false);
            setCancelShiftModal(false);
            setError({
                status: true,
                message: e,
            });
        }
    };

    const addAmount = shift
        ? shift.additional.reduce((sum, item) => {
              const value = item.amount || 0;
              return sum + (item.costType === "positive" ? -value : value);
          }, 0)
        : 0;

    const start = shift ? new Date(shift.start) : new Date();
    start.setHours(start.getUTCHours() + 7);
    const startHours = String(start.getHours()).padStart(2, "0");
    const startMinutes = String(start.getMinutes()).padStart(2, "0");
    const startSeconds = String(start.getSeconds()).padStart(2, "0");
    let end = new Date();
    if (shift && shift?.status !== "active") {
        end = new Date(shift?.end);
    }
    end.setHours(end.getUTCHours() + 7);
    const endHours = String(end.getHours()).padStart(2, "0");
    const endMinutes = String(end.getMinutes()).padStart(2, "0");
    const endSeconds = String(end.getSeconds()).padStart(2, "0");

    let badgeClass = "";
    let badgeText = "";
    switch (shift?.status) {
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

    const [day, month, year] = workday ? workday.date.split("/") : [new Date().getDate(), new Date().getMonth() + 1, new Date().getFullYear()];

    const startOfDay = new Date(year, month - 1, day);
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const now = new Date();

    return (
        <Card className="mb-3">
            {workdayLoading ? (
                <div className="loader-wrapper d-flex justify-content-center align-items-center w-100 mt-5">
                    <Loader type="ball-spin-fade-loader" />
                </div>
            ) : (
                <>
                    <CardHeader>
                        <CardTitle>
                            <img
                                className="rounded-circle me-2"
                                data-tooltip-id="my-tooltip"
                                data-tooltip-content={shift?.staffId.name_staff}
                                src={`${SERVER_URL}${shift?.staffId.avatar ? shift?.staffId.avatar : "/images/avatars/avatar.jpg"}`}
                                alt={shift?.staffId.name_staff}
                                style={{ width: 40, height: 40, objectFit: "cover" }}
                            />
                            Ca {`${startHours}:${startMinutes}:${startSeconds} - ${endHours}:${endMinutes}:${endSeconds} (${shift?.workdayId.date})`}
                            {" - "}&nbsp;
                            <span className={`badge ${badgeClass} mb-2`} style={{ fontSize: "0.6rem" }}>
                                {badgeText}
                            </span>
                        </CardTitle>
                        <div class="btn-actions-pane-right">
                            <Fragment>
                                <div className="d-inline-block m-2">
                                    {workday?.shifts.length > 1 &&
                                        shift?.status === "active" &&
                                        shift?.fromHandovers.every(item => item.status !== "complete") &&
                                        (user?._id === shift?.staffId._id || user?.is_admin === 1) && (
                                            <Button className="me-1" color="danger" onClick={toggleCancelShiftModal}>
                                                Hủy
                                            </Button>
                                        )}
                                    {now > endOfDay && shift?.status === "active" && (user?._id === shift?.staffId._id || user?.is_admin === 1) && (
                                        <Button
                                            className="me-1"
                                            color="warning"
                                            onClick={() => {
                                                setEndInput({
                                                    ...endInput,
                                                    amount: shift.amount,
                                                });
                                                setEndModal(true);
                                                const stkss = staffs.find(staff => staff.is_admin === 1).stks || [];
                                                setStks(stkss);
                                            }}>
                                            Kết thúc ngày
                                        </Button>
                                    )}
                                    {user?._id === shift?.staffId._id && shift?.status === "active" && (
                                        <Button
                                            color="primary"
                                            onClick={() => {
                                                setStartInput({ ...startInput, amount: shift.amount });
                                                setStartModal(true);
                                                setStks([]);
                                            }}>
                                            Kết thúc ca
                                        </Button>
                                    )}
                                </div>
                            </Fragment>
                        </div>
                    </CardHeader>
                    <CardBody className="p-0 pb-2">
                        {shift ? (
                            <>
                                <ListGroup className="rm-list-borders rm-list-borders-scroll" flush>
                                    <ListGroupItem style={{ padding: "0.5rem 1rem" }}>
                                        <div className="widget-content p-0">
                                            <div className="widget-content-outer">
                                                <div className="widget-content-wrapper">
                                                    <div className="widget-content-left">
                                                        <div className="widget-heading">Tiền còn trong ca</div>
                                                    </div>
                                                    <div className="widget-content-right">
                                                        <div className="widget-numbers text-primary" style={{ fontSize: "1.5rem" }}>
                                                            {new Intl.NumberFormat("en-US").format(shift.amount)}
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
                                                            {new Intl.NumberFormat("en-US").format(shift?.crmAmount || 0)}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </ListGroupItem>
                                    <ListGroupItem style={{ padding: "0.5rem 1rem 0 1rem" }}>
                                        <div className="widget-content p-0">
                                            <div className="widget-content-outer">
                                                <div className="widget-content-wrapper">
                                                    <div className="widget-content-left">
                                                        <div className="widget-heading">Phát sinh</div>
                                                    </div>
                                                    <div className="widget-content-right">
                                                        <div
                                                            className={"widget-numbers" + (addAmount > 0 ? " text-success" : " text-danger")}
                                                            style={{ fontSize: "1.5rem" }}>
                                                            {new Intl.NumberFormat("en-US").format(addAmount || 0)}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </ListGroupItem>
                                </ListGroup>
                                <Row style={{ padding: "0.5rem 1rem" }}>
                                    {(user?._id === shift?.staffId._id || user?.is_admin === 1) && (
                                        <>
                                            <Col className="mb-2" xs="2">
                                                <Select
                                                    value={
                                                        [
                                                            { value: "positive", label: "Dương" },
                                                            { value: "negative", label: "Âm" },
                                                        ].find(option => option.value === additionalInput.costType) || null
                                                    }
                                                    onChange={selected => {
                                                        setAdditionalInput({ ...additionalInput, costType: selected.value });
                                                    }}
                                                    options={[
                                                        { value: "positive", label: "Dương" },
                                                        { value: "negative", label: "Âm" },
                                                    ]}
                                                    placeholder="+ / -"
                                                    components={{
                                                        DropdownIndicator: () => null,
                                                        IndicatorSeparator: () => null,
                                                        ClearIndicator: () => null,
                                                    }}
                                                />
                                            </Col>
                                            <Col xs="4">
                                                <Input
                                                    type="text"
                                                    name="amount"
                                                    value={new Intl.NumberFormat("en-US").format(additionalInput.amount)}
                                                    onChange={e => {
                                                        let rawValue = e.target.value.replace(/,/g, "");
                                                        let numericValue = parseInt(rawValue, 10) || 0;

                                                        setAdditionalInput({
                                                            ...additionalInput,
                                                            amount: numericValue,
                                                        });
                                                    }}
                                                />
                                            </Col>
                                            <Col xs="4">
                                                <Input
                                                    type="text"
                                                    name="note"
                                                    value={additionalInput.note}
                                                    onChange={e => {
                                                        setAdditionalInput({
                                                            ...additionalInput,
                                                            note: e.target.value,
                                                        });
                                                    }}
                                                    placeholder="Lý do"
                                                />
                                            </Col>
                                            <Col xs="2">
                                                <Button
                                                    color="primary"
                                                    disabled={
                                                        !additionalInput.amount || !additionalInput.note || !additionalInput.costType || loading
                                                    }
                                                    onClick={addAdditional}>
                                                    <FontAwesomeIcon icon={faPlus}></FontAwesomeIcon>
                                                </Button>
                                            </Col>
                                        </>
                                    )}
                                    <Col xs="12" className={"mb-3" + (user?._id === shift?.staffId._id ? " mt-3" : "")}>
                                        {shift && shift.additional.length > 0 ? (
                                            <ListGroup>
                                                {shift?.additional.map((item, index) => {
                                                    return (
                                                        <ListGroupItem key={index}>
                                                            <div className="widget-content p-0">
                                                                <div className="widget-content-wrapper">
                                                                    <div className="widget-content-left">
                                                                        <div className="widget-heading">{item.note}</div>
                                                                    </div>

                                                                    <div className="widget-content-right">
                                                                        <b
                                                                            className={
                                                                                "me-2" +
                                                                                (item.costType === "positive" ? " text-success" : " text-danger")
                                                                            }>
                                                                            {(item.costType === "positive" ? "+ " : "- ") +
                                                                                new Intl.NumberFormat("en-US").format(item.amount)}
                                                                        </b>
                                                                        <Button className="border-0 btn-transition" outline color="danger">
                                                                            <FontAwesomeIcon
                                                                                icon={faTrashAlt}
                                                                                onClick={() => deleteAdditional(item._id)}
                                                                            />
                                                                        </Button>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </ListGroupItem>
                                                    );
                                                })}
                                            </ListGroup>
                                        ) : (
                                            <div className="mb-4"></div>
                                        )}
                                    </Col>
                                </Row>
                                <Row>
                                    <div id="accordion" className="accordion-wrapper mb-3">
                                        <Card>
                                            <CardHeader id="headingOne" className="p-2">
                                                <Button
                                                    block
                                                    color="link"
                                                    className="text-start m-0 p-0"
                                                    onClick={() => toggleAccordion(0)}
                                                    aria-expanded={accordion[0]}
                                                    aria-controls="collapseOne">
                                                    <b className="m-0 p-0" style={{ fontSize: "0.88rem" }}>
                                                        DS bàn giao vào
                                                    </b>
                                                </Button>
                                            </CardHeader>
                                            <Collapse isOpen={accordion[0]} data-parent="#accordion" id="collapseOne" aria-labelledby="headingOne">
                                                <CardBody className="p-0">
                                                    <Table responsive hover striped bordered className="align-middle mb-0">
                                                        <thead>
                                                            <tr>
                                                                <th className="text-center">Thời gian</th>
                                                                <th className="text-center">Ng chuyển</th>
                                                                <th className="text-center">Ng nhận</th>
                                                                <th className="text-center">Số tiền</th>
                                                                <th className="text-center">Trạng thái</th>
                                                                <th className="text-center">#</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {shift?.fromHandovers.map((item, index) => {
                                                                let badgeClass = "";
                                                                let badgeText = "";
                                                                switch (item.status) {
                                                                    case "cancel":
                                                                        badgeClass = "bg-danger";
                                                                        badgeText = "hủy";
                                                                        break;
                                                                    case "processing":
                                                                        badgeClass = "bg-warning";
                                                                        badgeText = "Đang xử lý";
                                                                        break;
                                                                    case "complete":
                                                                        badgeClass = "bg-success";
                                                                        badgeText = "Thành công";
                                                                        break;
                                                                    default:
                                                                        badgeClass = "bg-light";
                                                                        badgeText = "Chưa xác định";
                                                                }
                                                                return (
                                                                    <tr key={index}>
                                                                        <td className="text-center">{formatDate(item.createdAt)}</td>
                                                                        <td className="text-center">
                                                                            <img
                                                                                className="rounded-circle"
                                                                                data-tooltip-id="my-tooltip"
                                                                                data-tooltip-content={item.from.name_staff}
                                                                                src={`${SERVER_URL}${
                                                                                    item.from.avatar ? item.from.avatar : "/images/avatars/avatar.jpg"
                                                                                }`}
                                                                                alt={item.from.name_staff}
                                                                                style={{ width: 40, height: 40, objectFit: "cover" }}
                                                                            />
                                                                        </td>
                                                                        <td className="text-center">
                                                                            <img
                                                                                className="rounded-circle"
                                                                                data-tooltip-id="my-tooltip"
                                                                                data-tooltip-content={item.to.name_staff}
                                                                                src={`${SERVER_URL}${
                                                                                    item.to.avatar ? item.to.avatar : "/images/avatars/avatar.jpg"
                                                                                }`}
                                                                                alt={item.to.name_staff}
                                                                                style={{ width: 40, height: 40, objectFit: "cover" }}
                                                                            />
                                                                        </td>
                                                                        <td className="text-center">
                                                                            {new Intl.NumberFormat("en-US").format(item.amount)}
                                                                        </td>
                                                                        <td className="text-center">
                                                                            <span className={`badge ${badgeClass}`}>{badgeText}</span>
                                                                        </td>
                                                                        <td className="text-center">
                                                                            {item.status === "processing" && (
                                                                                <>
                                                                                    {user._id === item.to._id && (
                                                                                        <button
                                                                                            className="btn btn-sm btn-success me-1 mb-1"
                                                                                            data-tooltip-id="my-tooltip"
                                                                                            data-tooltip-content="Xác nhận bàn giao"
                                                                                            onClick={() => {
                                                                                                setConfirmHandover(item);
                                                                                                toggleConfirmModal(true);
                                                                                            }}>
                                                                                            <FontAwesomeIcon icon={faCheck} />
                                                                                        </button>
                                                                                    )}
                                                                                    {user._id === item.from._id && (
                                                                                        <>
                                                                                            <button
                                                                                                className="btn btn-sm btn-warning me-1 mb-1"
                                                                                                data-tooltip-id="my-tooltip"
                                                                                                data-tooltip-content="Chỉnh sửa bàn giao"
                                                                                                onClick={() => {
                                                                                                    setUpdateHandover(item);
                                                                                                    toggleUpdateModal(true);
                                                                                                    const stkss = staffs.find(
                                                                                                        staff => staff._id === item.to._id
                                                                                                    ).stks;
                                                                                                    setStks(stkss);
                                                                                                }}>
                                                                                                <FontAwesomeIcon icon={faPen} />
                                                                                            </button>
                                                                                        </>
                                                                                    )}
                                                                                    {(user._id === item.from._id || user._id === item.to._id) && (
                                                                                        <button
                                                                                            className="btn btn-sm btn-danger me-1 mb-1"
                                                                                            data-tooltip-id="my-tooltip"
                                                                                            data-tooltip-content="Hủy"
                                                                                            onClick={() => {
                                                                                                setConfirmHandover(item);
                                                                                                toggleCancelModal(true);
                                                                                            }}>
                                                                                            <FontAwesomeIcon icon={faMinus} />
                                                                                        </button>
                                                                                    )}
                                                                                </>
                                                                            )}
                                                                            {user._id === item.from._id && item.status !== "cancel" && (
                                                                                <>
                                                                                    <button
                                                                                        className="btn btn-sm btn-info me-1 mb-1"
                                                                                        data-tooltip-id="my-tooltip"
                                                                                        data-tooltip-content="Xem QR"
                                                                                        onClick={() => {
                                                                                            setHandover(item);
                                                                                            toggleQrModal(true);
                                                                                        }}>
                                                                                        <FontAwesomeIcon icon={faMoneyBill} />
                                                                                    </button>
                                                                                </>
                                                                            )}
                                                                            {user.is_admin === 1 && item.status === "complete" && (
                                                                                <>
                                                                                    <button
                                                                                        className="btn btn-sm btn-warning me-1 mb-1"
                                                                                        data-tooltip-id="my-tooltip"
                                                                                        data-tooltip-content="Hoàn tác"
                                                                                        onClick={() => {
                                                                                            setConfirmHandover(item);
                                                                                            toggleUndoModal();
                                                                                        }}>
                                                                                        <FontAwesomeIcon icon={faUndoAlt} />
                                                                                    </button>
                                                                                </>
                                                                            )}
                                                                        </td>
                                                                    </tr>
                                                                );
                                                            })}
                                                            <tr>
                                                                <td colSpan="3"></td>
                                                                <td className="text-center">
                                                                    {new Intl.NumberFormat("en-US").format(
                                                                        shift?.fromHandovers
                                                                            .filter(item => item.status === "complete")
                                                                            .reduce((sum, item) => sum + item.amount, 0)
                                                                    )}
                                                                </td>
                                                                <td colSpan="2"></td>
                                                            </tr>
                                                        </tbody>
                                                    </Table>
                                                </CardBody>
                                            </Collapse>
                                        </Card>
                                        <Card>
                                            <CardHeader className="b-radius-0 p-2" id="headingTwo">
                                                <Button
                                                    block
                                                    color="link"
                                                    className="text-start m-0 p-0"
                                                    onClick={() => toggleAccordion(1)}
                                                    aria-expanded={accordion[1]}
                                                    aria-controls="collapseTwo">
                                                    <b className="m-0 p-0" style={{ fontSize: "0.88rem" }}>
                                                        DS bàn giao ra
                                                    </b>
                                                </Button>
                                            </CardHeader>
                                            <Collapse isOpen={accordion[1]} data-parent="#accordion" id="collapseTwo">
                                                <CardBody className="p-0">
                                                    <Table responsive hover striped bordered className="align-middle mb-0">
                                                        <thead>
                                                            <tr>
                                                                <th className="text-center">Thời gian</th>
                                                                <th className="text-center">Ng chuyển</th>
                                                                <th className="text-center">Ng nhận</th>
                                                                <th className="text-center">Số tiền</th>
                                                                <th className="text-center">Trạng thái</th>
                                                                <th className="text-center">#</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {shift?.toHandovers.map((item, index) => {
                                                                let badgeClass = "";
                                                                let badgeText = "";
                                                                switch (item.status) {
                                                                    case "cancel":
                                                                        badgeClass = "bg-danger";
                                                                        badgeText = "hủy";
                                                                        break;
                                                                    case "processing":
                                                                        badgeClass = "bg-warning";
                                                                        badgeText = "Đang xử lý";
                                                                        break;
                                                                    case "complete":
                                                                        badgeClass = "bg-success";
                                                                        badgeText = "Thành công";
                                                                        break;
                                                                    default:
                                                                        badgeClass = "bg-light";
                                                                        badgeText = "Chưa xác định";
                                                                }
                                                                return (
                                                                    <tr key={index}>
                                                                        <td className="text-center">{formatDate(item.createdAt)}</td>
                                                                        <td className="text-center">
                                                                            <img
                                                                                className="rounded-circle"
                                                                                data-tooltip-id="my-tooltip"
                                                                                data-tooltip-content={item.from.name_staff}
                                                                                src={`${SERVER_URL}${
                                                                                    item.from.avatar ? item.from.avatar : "/images/avatars/avatar.jpg"
                                                                                }`}
                                                                                alt={item.from.name_staff}
                                                                                style={{ width: 40, height: 40, objectFit: "cover" }}
                                                                            />
                                                                        </td>
                                                                        <td className="text-center">
                                                                            <img
                                                                                className="rounded-circle"
                                                                                data-tooltip-id="my-tooltip"
                                                                                data-tooltip-content={item.to.name_staff}
                                                                                src={`${SERVER_URL}${
                                                                                    item.to.avatar ? item.to.avatar : "/images/avatars/avatar.jpg"
                                                                                }`}
                                                                                alt={item.to.name_staff}
                                                                                style={{ width: 40, height: 40, objectFit: "cover" }}
                                                                            />
                                                                        </td>
                                                                        <td className="text-center">
                                                                            {new Intl.NumberFormat("en-US").format(item.amount)}
                                                                        </td>
                                                                        <td className="text-center">
                                                                            <span className={`badge ${badgeClass}`}>{badgeText}</span>
                                                                        </td>
                                                                        <td className="text-center">
                                                                            {item.status === "processing" && (
                                                                                <>
                                                                                    {user._id === item.to._id && (
                                                                                        <button
                                                                                            className="btn btn-sm btn-success me-1 mb-1"
                                                                                            data-tooltip-id="my-tooltip"
                                                                                            data-tooltip-content="Xác nhận bàn giao"
                                                                                            onClick={() => {
                                                                                                setConfirmHandover(item);
                                                                                                toggleConfirmModal(true);
                                                                                            }}>
                                                                                            <FontAwesomeIcon icon={faCheck} />
                                                                                        </button>
                                                                                    )}
                                                                                    {user._id === item.from._id && (
                                                                                        <>
                                                                                            <button
                                                                                                className="btn btn-sm btn-warning me-1 mb-1"
                                                                                                data-tooltip-id="my-tooltip"
                                                                                                data-tooltip-content="Chỉnh sửa bàn giao"
                                                                                                onClick={() => {
                                                                                                    setUpdateHandover(item);
                                                                                                    toggleUpdateModal(true);
                                                                                                    const stkss = staffs.find(
                                                                                                        staff => staff._id === item.to._id
                                                                                                    ).stks;
                                                                                                    setStks(stkss);
                                                                                                }}>
                                                                                                <FontAwesomeIcon icon={faPen} />
                                                                                            </button>
                                                                                        </>
                                                                                    )}
                                                                                    {(user._id === item.from._id || user._id === item.to._id) && (
                                                                                        <button
                                                                                            className="btn btn-sm btn-danger me-1 mb-1"
                                                                                            data-tooltip-id="my-tooltip"
                                                                                            data-tooltip-content="Hủy"
                                                                                            onClick={() => {
                                                                                                setConfirmHandover(item);
                                                                                                toggleCancelModal(true);
                                                                                            }}>
                                                                                            <FontAwesomeIcon icon={faMinus} />
                                                                                        </button>
                                                                                    )}
                                                                                </>
                                                                            )}
                                                                            {user._id === item.from._id && item.status !== "cancel" && (
                                                                                <>
                                                                                    <button
                                                                                        className="btn btn-sm btn-info me-1 mb-1"
                                                                                        data-tooltip-id="my-tooltip"
                                                                                        data-tooltip-content="Xem QR"
                                                                                        onClick={() => {
                                                                                            setHandover(item);
                                                                                            toggleQrModal(true);
                                                                                        }}>
                                                                                        <FontAwesomeIcon icon={faMoneyBill} />
                                                                                    </button>
                                                                                </>
                                                                            )}
                                                                            {user.is_admin === 1 && item.status === "complete" && (
                                                                                <>
                                                                                    <button
                                                                                        className="btn btn-sm btn-warning me-1 mb-1"
                                                                                        data-tooltip-id="my-tooltip"
                                                                                        data-tooltip-content="Hoàn tác"
                                                                                        onClick={() => {
                                                                                            setConfirmHandover(item);
                                                                                            toggleUndoModal();
                                                                                        }}>
                                                                                        <FontAwesomeIcon icon={faUndoAlt} />
                                                                                    </button>
                                                                                </>
                                                                            )}
                                                                        </td>
                                                                    </tr>
                                                                );
                                                            })}
                                                            <tr>
                                                                <td colSpan="3"></td>
                                                                <td className="text-center">
                                                                    {new Intl.NumberFormat("en-US").format(
                                                                        shift?.toHandovers
                                                                            .filter(item => item.status === "complete")
                                                                            .reduce((sum, item) => sum + item.amount, 0)
                                                                    )}
                                                                </td>
                                                                <td colSpan="2"></td>
                                                            </tr>
                                                        </tbody>
                                                    </Table>
                                                </CardBody>
                                            </Collapse>
                                        </Card>
                                    </div>
                                </Row>
                            </>
                        ) : (
                            <div className="text-center text-muted p-4">
                                <h3>Chưa có dữ liệu</h3>
                            </div>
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
                    </CardBody>
                </>
            )}
            <Modal isOpen={confirmModal} toggle={toggleConfirmModal}>
                <ModalHeader toggle={toggleConfirmModal}>
                    <span style={{ fontWeight: "bold" }}>Xác nhận đã nhận được tiền bàn giao</span>
                </ModalHeader>
                <ModalBody>
                    Số tiền: <span className="fw-bold text-danger">{new Intl.NumberFormat("en-US").format(confirmHandover?.amount)}</span> VND <br />
                    Từ: <span className="fw-bold">{confirmHandover?.from.name_staff}</span>
                    <br />
                    Đến: <span className="fw-bold">{confirmHandover?.to.name_staff}</span>
                    <br />
                    Thời gian tạo: <span className="fw-bold">{formatDate(confirmHandover?.createdAt)}</span>
                </ModalBody>
                <ModalFooter>
                    <Button color="link" onClick={toggleConfirmModal}>
                        Cancel
                    </Button>
                    <Button
                        color="primary"
                        disabled={loading}
                        onClick={() => {
                            handleConfirmHandover(confirmHandover._id);
                        }}>
                        {loading ? "Đang xác nhận..." : "Xác nhận"}
                    </Button>{" "}
                </ModalFooter>
            </Modal>
            <Modal isOpen={cancelModal} toggle={toggleCancelModal}>
                <ModalHeader toggle={toggleCancelModal}>
                    <span style={{ fontWeight: "bold" }}>Xác nhận hủy bàn giao</span>
                </ModalHeader>
                <ModalBody>
                    Số tiền: <span className="fw-bold text-danger">{new Intl.NumberFormat("en-US").format(confirmHandover?.amount)}</span> VND <br />
                    Từ: <span className="fw-bold">{confirmHandover?.from.name_staff}</span>
                    <br />
                    Đến: <span className="fw-bold">{confirmHandover?.to.name_staff}</span>
                    <br />
                    Thời gian tạo: <span className="fw-bold">{formatDate(confirmHandover?.createdAt)}</span>
                </ModalBody>
                <ModalFooter>
                    <Button color="link" onClick={toggleCancelModal}>
                        Cancel
                    </Button>
                    <Button
                        color="danger"
                        disabled={loading}
                        onClick={() => {
                            handleCancelHandover(confirmHandover._id);
                        }}>
                        {loading ? "Đang xác nhận..." : "Xác nhận hủy"}
                    </Button>{" "}
                </ModalFooter>
            </Modal>
            <Modal isOpen={undoModal} toggle={toggleUndoModal}>
                <ModalHeader toggle={toggleUndoModal}>
                    <span style={{ fontWeight: "bold" }}>Xác nhận hoàn tác bàn giao</span>
                </ModalHeader>
                <ModalBody>
                    Số tiền: <span className="fw-bold text-danger">{new Intl.NumberFormat("en-US").format(confirmHandover?.amount)}</span> VND <br />
                    Từ: <span className="fw-bold">{confirmHandover?.from.name_staff}</span>
                    <br />
                    Đến: <span className="fw-bold">{confirmHandover?.to.name_staff}</span>
                    <br />
                    Thời gian tạo: <span className="fw-bold">{formatDate(confirmHandover?.createdAt)}</span>
                </ModalBody>
                <ModalFooter>
                    <Button color="link" onClick={toggleUndoModal}>
                        Cancel
                    </Button>
                    <Button
                        color="danger"
                        disabled={loading}
                        onClick={() => {
                            handleUndoHandover(confirmHandover._id);
                        }}>
                        {loading ? "Đang hoàn tác..." : "Hoàn tác"}
                    </Button>{" "}
                </ModalFooter>
            </Modal>
            <Modal isOpen={cancelShiftModal} toggle={toggleCancelShiftModal}>
                <ModalHeader toggle={toggleCancelShiftModal}>
                    <span style={{ fontWeight: "bold" }}>Xác nhận hủy ca làm việc</span>
                </ModalHeader>
                <ModalBody>
                    Ca:{" "}
                    <span className="fw-bold text-danger">{`${startHours}:${startMinutes}:${startSeconds} - ${endHours}:${endMinutes}:${endSeconds} (${shift?.workdayId.date})`}</span>{" "}
                    <br />
                    Nhân viên: <span className="fw-bold">{shift?.staffId.name_staff}</span>
                    <br />
                </ModalBody>
                <ModalFooter>
                    <Button color="link" onClick={toggleCancelShiftModal}>
                        Cancel
                    </Button>
                    <Button
                        color="danger"
                        disabled={loading}
                        onClick={() => {
                            handleCancelShift();
                        }}>
                        {loading ? "Đang xác nhận..." : "Xác nhận hủy"}
                    </Button>{" "}
                </ModalFooter>
            </Modal>
            <Modal isOpen={updateModal} toggle={toggleUpdateModal} className="modal-lg" style={{ marginTop: "10rem" }}>
                <ModalHeader toggle={toggleUpdateModal}>Chỉnh sửa bàn giao</ModalHeader>
                <ModalBody className="p-3" onKeyDown={e => e.key === "Enter" && !loading && handleUpdateHandover(updateHandover._id)}>
                    <Row>
                        <Col lg={1} md={2} xs={3} className="mb-4">
                            <Label>Ca</Label>
                        </Col>
                        <Col lg={5} md={4} xs={9} className="mb-4">
                            <Input
                                type="text"
                                value={`${startHours}:${startMinutes}:${startSeconds} - ${endHours}:${endMinutes}:${endSeconds} (${shift?.workdayId.date})`}
                                disabled
                            />
                        </Col>
                        <Col lg={1} md={2} xs={3}>
                            <Label>Nhân viên</Label>
                        </Col>
                        <Col lg={5} md={4} xs={9} className="mb-4">
                            <Input type="text" value={shift?.staffId.name_staff} disabled />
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
                                        .find(option => option.value === updateHandover.stkId?._id) || null
                                }
                                onChange={selected => {
                                    setUpdateHandover({
                                        ...updateHandover,
                                        stkId: stks.find(stk => stk._id === selected.value),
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
                                value={new Intl.NumberFormat("en-US").format(updateHandover.amount)}
                                onChange={e => {
                                    let rawValue = e.target.value.replace(/,/g, "");
                                    let numericValue = parseInt(rawValue, 10) || 0;

                                    setUpdateHandover({
                                        ...updateHandover,
                                        amount: numericValue,
                                    });
                                }}
                            />
                        </Col>
                    </Row>
                </ModalBody>
                <ModalFooter>
                    <Button color="secondary" onClick={toggleUpdateModal}>
                        Hủy
                    </Button>
                    <Button
                        color="primary"
                        disabled={!updateHandover.amount || loading}
                        onClick={() => {
                            handleUpdateHandover(updateHandover._id);
                        }}>
                        {loading ? "Đang sửa..." : "Sửa"}
                    </Button>
                </ModalFooter>
            </Modal>
            <Modal isOpen={startModal} toggle={toggleStartModal} className="modal-lg" style={{ marginTop: "10rem" }}>
                <ModalHeader toggle={toggleStartModal}>Kết thúc ca và bàn giao tiền</ModalHeader>
                <ModalBody className="p-4" onKeyDown={e => e.key === "Enter" && !loading && startShift()}>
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
                    <Button color="primary" disabled={loading} onClick={startShift}>
                        {loading ? "Đang xác nhận..." : "Xác nhận"}
                    </Button>{" "}
                </ModalFooter>
            </Modal>
            <Modal isOpen={endModal} toggle={toggleEndModal} className="modal-lg" style={{ marginTop: "10rem" }}>
                <ModalHeader toggle={toggleEndModal}>Kết thúc ngày và bàn giao tiền cho Admin</ModalHeader>
                <ModalBody className="p-4" onKeyDown={e => e.key === "Enter" && !loading && endWorkday()}>
                    <Row className="mb-4">
                        <Col md={3}>
                            <Label>Admin</Label>
                        </Col>
                        <Col md={9}>
                            <Select
                                value={
                                    staffs
                                        .map(staff => ({ value: staff._id, label: staff.name_staff }))
                                        .find(option => option.value === "67bfedd19a7ee1fad78f1ea7") || null
                                }
                                onChange={selected => {
                                    setStartInput({
                                        ...startInput,
                                        staffId: selected.value,
                                    });
                                }}
                                placeholder="Chọn nhân viên"
                                disabled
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
                                        .find(option => option.value === endInput.stkId) || null
                                }
                                onChange={selected => {
                                    setEndInput({
                                        ...endInput,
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
                                value={new Intl.NumberFormat("en-US").format(endInput.amount)}
                                onChange={e => {
                                    let rawValue = e.target.value.replace(/,/g, "");
                                    let numericValue = parseInt(rawValue, 10) || 0;

                                    setEndInput({
                                        ...endInput,
                                        amount: numericValue,
                                    });
                                }}
                            />
                        </Col>
                    </Row>
                </ModalBody>
                <ModalFooter>
                    <Button color="link" onClick={toggleEndModal}>
                        Hủy
                    </Button>
                    <Button color="primary" disabled={loading} onClick={endWorkday}>
                        {loading ? "Đang xác nhận..." : "Xác nhận"}
                    </Button>{" "}
                </ModalFooter>
            </Modal>
            <SweetAlert title={error.message} show={error.status} type="error" onConfirm={() => setError({ status: false, message: "" })} />
            <ReactTooltip id="my-tooltip" place="bottom" />
        </Card>
    );
};

export default ShiftComponent;
