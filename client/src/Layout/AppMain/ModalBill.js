import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Button, Modal, ModalBody, ModalFooter, ModalHeader } from "reactstrap";
import { getHandoverByStaff, getWorkdayByDate, setStatus, toggleModal } from "../../reducers/workdaySlice";
import { useHistory } from "react-router-dom";
import { formatDate } from "../../DemoPages/Transactions/Tables/data";
import { confirmHandoverService } from "../../services/handoverService";

const ModalBill = () => {
    const handovers = useSelector(state => state.workday.handovers);
    const [loading, setLoading] = useState(false);
    const dispatch = useDispatch();
    const history = useHistory();
    const modal = useSelector(state => state.workday.modal);

    const toggle = () => {
        dispatch(toggleModal());
    };
    useEffect(() => {
        dispatch(getHandoverByStaff());
    }, [dispatch]);

    const handleNavigate = async () => {
        toggle();
        if (handovers[0].toShift) {
            await dispatch(
                getWorkdayByDate({
                    date: handovers[0].toShift.workdayId.date,
                })
            );
        } else {
            await dispatch(
                getWorkdayByDate({
                    date: handovers[0].fromShift.workdayId.date,
                })
            );
        }

        await dispatch(setStatus());
        await history.push("/workday");
    };

    const handleConfirmHandover = async id => {
        try {
            setLoading(true);
            await confirmHandoverService(id);
            toggle();
            setLoading(false);
        } catch (e) {
            setLoading(false);
            console.log(e);
        }
    };

    return (
        <>
            {handovers.length > 0 && (
                <Modal isOpen={modal} toggle={toggle}>
                    <ModalHeader toggle={toggle}>
                        <span className="text-danger" style={{ fontWeight: "bold" }}>
                            Bạn có bàn giao chưa được xác nhận
                        </span>
                    </ModalHeader>
                    <ModalBody>
                        Số tiền: <span className="fw-bold text-danger">{new Intl.NumberFormat("en-US").format(handovers[0]?.amount)}</span> VND <br />
                        Từ: <span className="fw-bold">{handovers[0]?.from.name_staff}</span>
                        <br />
                        Loại bàn giao:{" "}
                        <span className="fw-bold">
                            {handovers[0]?.handoverType === "start" && "Admin bàn giao tiền"}
                            {handovers[0]?.handoverType === "end" && "Bàn giao tiền lại cho Admin"}
                            {handovers[0]?.handoverType === "active" && "Bàn giao tiền từ ca sang ca khác"}
                        </span>{" "}
                        <br />
                        Thời gian tạo: <span className="fw-bold">{formatDate(handovers[0]?.createdAt)}</span>
                    </ModalBody>
                    <ModalFooter>
                        <Button color="secondary" onClick={toggle}>
                            Hủy
                        </Button>
                        <Button color="warning" onClick={handleNavigate}>
                            {loading ? "Loading..." : "Xem chi tiết"}
                        </Button>
                        <Button color="primary" onClick={() => handleConfirmHandover(handovers[0]._id)}>
                            {loading ? "Đang xác nhận..." : "Xác nhận"}
                        </Button>
                    </ModalFooter>
                </Modal>
            )}
        </>
    );
};

export default ModalBill;
