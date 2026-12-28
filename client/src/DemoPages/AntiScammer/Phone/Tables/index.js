import { useCallback } from "react";
import { useState } from "react";
import Loader from "react-loaders";
import { Combobox } from "react-widgets/cjs";
import { Button, Card, CardFooter, CardHeader, Col, Input, Label, Modal, ModalBody, ModalFooter, ModalHeader, Row, Table } from "reactstrap";
import { createPhoneService, deletePhoneService, fetchPhonesService, updatePhoneService } from "../../../../antiScammerServices/phoneService";
import { useEffect } from "react";
import SweetAlert from 'react-bootstrap-sweetalert';
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPen, faPlus, faTrash } from "@fortawesome/free-solid-svg-icons";
import PaginationTable from "../../../Transactions/Tables/PaginationTable";
import { fetchBankApi } from "../../../../services/bankApiService";

const PhoneTable = () => {
    const [loading, setLoading] = useState(false);
    const [createLoading, setCreateLoading] = useState(false);
    const [phones, setPhones] = useState({
        docs: [],
    });
    const [phone, setPhone] = useState(null);
    const [createModal, setCreateModal] = useState(false);
    const [updateModal, setUpdateModal] = useState(false);
    const [deleteModal, setDeleteModal] = useState(false);
    const [banks, setBanks] = useState([]);
    const [error, setError] = useState({
        status: false,
        message: ''
    });
    const [filters, setFilters] = useState({
        page: 1,
        limit: 20,
        search: ''
    });
    const [createInput, setCreateInput] = useState({
        phone: '',
        note: ''
    });
    const [updateInput, setUpdateInput] = useState({
        phone: '',
        note: ''
    });
    const toggleCreate = () => {
        setCreateModal(!createModal);
    };

    const toggleUpdate = () => {
        setUpdateModal(!updateModal);
    };

    const toggleDelete = () => {
        setDeleteModal(!deleteModal);
    };

    const getPhones = useCallback(async () => {
        try {
            if (!filters.search) setLoading(true);
            const response = await fetchPhonesService({});
            setPhones(response.data);
            setLoading(false);
        } catch (err) {
            console.log(err);
            setLoading(false);
            setError({
                status: true,
                message: err
            })
        }
    }, [filters]);

    const getBanks = useCallback(async () => {
        try {
            const response = await fetchBankApi();
            setBanks(response.data);
        } catch (err) {
            console.log(err);
        }
    }, []);

    useEffect(() => {
        getPhones();
        getBanks();
    }, [getPhones, getBanks]);

    const getBankName = (code) => {
        const bank = banks.find(b => b.bankCode === code);
        return bank ? bank.bankName : code;
    };

    const handleCreate = async () => {
        try {
            setCreateLoading(true);
            await createPhoneService({
                phones: createInput.phone.split('\n'),
                note: createInput.note
            });
            await getPhones();
            setCreateInput({
                phone: '',
                note: ''
            })
            setCreateLoading(false);
            setCreateModal(false);
        } catch (err) {
            console.log(err);
            setCreateLoading(false);
            setCreateModal(false);
            setError({
                status: true,
                message: err
            })
        }
    };

    const handleUpdate = async () => {
        try {
            setCreateLoading(true);
            await updatePhoneService(phone._id, updateInput);
            await getPhones();
            setUpdateInput({
                phone: '',
                note: ''
            })
            setCreateLoading(false);
            setUpdateModal(false);
        } catch (err) {
            console.log(err);
            setCreateLoading(false);
            setUpdateModal(false);
            setError({
                status: true,
                message: err
            })
        }
    };

    const handleDelete = async () => {
        try {
            setCreateLoading(true);
            await deletePhoneService(phone._id);
            await getPhones();
            setCreateLoading(false);
            setDeleteModal(false);
        } catch (err) {
            console.log(err);
            setCreateLoading(false);
            setDeleteModal(false);
            setError({
                status: true,
                message: err
            })
        }
    };

    return (<Card className="main-card mb-3">
        {loading ? (
            <div className="loader-wrapper d-flex justify-content-center align-items-center w-100 mt-5">
                <Loader type="ball-spin-fade-loader" />
            </div>
        ) : ( <>
            <CardHeader className="mt-2">
                <Button color="info" className="me-1 al-min-width-max-content" style={{minWidth: 'max-content', textTransform: 'none'}} onClick={toggleCreate}>
                    <FontAwesomeIcon icon={faPlus}></FontAwesomeIcon>
                </Button>
                <div className="btn-actions-pane-right">
                    <Input 
                        name="search"
                        value={filters.search}
                        placeholder="Search..."
                        onChange={(e) => {
                            setFilters({
                                ...filters,
                                search: e.target.value
                            })
                        }}
                        onKeyDown={(e) => e.key === "Enter" && getPhones()}
                    />
                </div> 
            </CardHeader>
            <Table responsive hover striped borderless className="align-middle mb-0">
                <thead>
                    <tr>
                        <th className="text-center">Số điện thoại</th>
                        <th className="text-center">Ghi chú</th>
                        <th className="text-center">#</th>
                    </tr>
                </thead>
                <tbody>
                    {phones.docs.map((item) => <tr>
                        <td className="text-center text-muted">{item.phone}</td>
                        <td className="text-center text-muted" style={{maxWidth: '500px'}}>{item.note}</td>
                        <td className="text-center">
                            <button 
                                className="btn btn-sm btn-info me-1 mb-1" 
                                data-tooltip-id="my-tooltip" 
                                data-tooltip-content="Chỉnh sửa"
                                onClick={() => {
                                    setPhone(item);
                                    setUpdateInput({
                                        phone: item.phone,
                                        note: item.note
                                    });
                                    setUpdateModal(true);
                                }}
                            >
                                <FontAwesomeIcon icon={faPen}></FontAwesomeIcon>
                            </button>
                            <button className="btn btn-sm btn-danger me-1 mb-1" data-tooltip-id="my-tooltip" data-tooltip-content="Xóa" onClick={() => { setPhone(item);setDeleteModal(true)}}>
                                <FontAwesomeIcon icon={faTrash}></FontAwesomeIcon>
                            </button>
                        </td>
                    </tr>)}
                </tbody>
            </Table>
            <CardFooter className="d-block text-center">
                <Row className="mt-2">
                    <Col md={11}>
                        <PaginationTable
                            totalPages={phones.totalPages}
                            currentPage={phones.page}
                            hasPrevPage={phones.hasPrevPage}
                            hasNextPage={phones.hasNextPage}
                            onPageChange={(page) => {
                                setFilters({
                                    ...filters,
                                    page
                                })
                            }}
                        />
                    </Col>
                    <Col md={1}>
                        <Combobox 
                            data={[20, 50, 100]} 
                            defaultValue={[10]} 
                            value={filters.limit} 
                            onChange={(value) => {
                               setFilters({
                                   ...filters,
                                   limit: value
                               })
                            }
                        }/>
                    </Col>
                </Row>

            </CardFooter>
        </>)}
        <Modal isOpen={createModal} toggle={toggleCreate} className="modal-lg" style={{marginTop: '10rem'}}>
            <ModalHeader toggle={toggleCreate}>Thêm số điện thoại</ModalHeader>
            <ModalBody className="p-4" onKeyDown={(e) => e.key === "Enter" && !createLoading && handleCreate()}>
                <Row className="mb-4">
                    <Col md={3}>
                        <Label>Số điện thoại (Ngăn cách bằng dấu xuống dòng)</Label>
                    </Col>
                    <Col md={9}>
                        <textarea
                            className="form-control"
                            name="phone"
                            id="phone"
                            rows={5}
                            value={createInput.phone}
                            onChange={(e) => {
                                const value = e.target.value;
                                const match = value.match(/[\d\n]+/g);
                                setCreateInput((prev) => ({ ...prev, phone: match ? match[0] : '' }));
                            }}
                            onKeyDown={(e) => e.key === "Enter" && e.stopPropagation()}
                        />
                    </Col>
                </Row>
                <Row className="mb-4">
                    <Col md={3}>
                        <Label>Ghi chú</Label>
                    </Col>
                    <Col md={9}>
                        <textarea
                            className="form-control"
                            name="note"
                            id="note"
                            rows={3}
                            value={createInput.note}
                            onChange={(e) => setCreateInput((prev) => ({ ...prev, note: e.target.value }))}
                        />
                    </Col>
                </Row>
            </ModalBody>
            <ModalFooter>
                <Button color="secondary" onClick={toggleCreate}>Hủy</Button>
                <Button color="primary" className="me-1" onClick={handleCreate} disabled={createLoading}>{ createLoading ? 'Đang tạo...' : 'Tạo'}</Button>
            </ModalFooter>
        </Modal>
        <Modal isOpen={updateModal} toggle={toggleUpdate} className="modal-lg" style={{marginTop: '10rem'}}>
            <ModalHeader toggle={toggleUpdate}>Sửa số điện thoại</ModalHeader>
            <ModalBody className="p-4" onKeyDown={(e) => e.key === "Enter" && !createLoading && handleUpdate()}>
                <Row className="mb-4">
                    <Col md={3}>
                        <Label>Số điện thoại</Label>
                    </Col>
                    <Col md={9}>
                        <Input
                            type="text"
                            name="phone"
                            value={updateInput.phone}
                            onChange={(e) => {
                                const value = e.target.value;
                                const match = value.match(/(\d+)/);
                                setUpdateInput((prev) => ({ ...prev, phone: match ? match[0] : '' }));
                            }}
                        />
                    </Col>
                </Row>
                <Row className="mb-4">
                    <Col md={3}>
                        <Label>Ghi chú</Label>
                    </Col>
                    <Col md={9}>
                        <textarea
                            className="form-control"
                            name="note"
                            id="note"
                            rows={3}
                            value={updateInput.note}
                            onChange={(e) => setUpdateInput((prev) => ({ ...prev, note: e.target.value }))}
                        />
                    </Col>
                </Row>
                {phone && phone.scammers.length > 0 && <Row className="mb-4">
                    <Table responsive hover striped borderless className="align-middle mb-0">
                        <thead>
                            <tr>
                                <th className="text-center">UID FB</th>
                                <th className="text-center">UID FB nạn nhân</th>
                                <th className="text-center">SĐT</th>
                                <th className="text-center">Tài khoản ngân hàng</th>
                                <th className="text-center">Ghi chú</th>
                            </tr>
                        </thead>
                        <tbody>
                            {phone?.scammers.map((item) => <tr>
                                <td className="text-center text-muted">
                                    {item.uidFbs.map((uidFb) => <>{uidFb}<br /></>)}
                                </td>
                                <td className="text-center text-muted">
                                    {item.vtUidFbs.map((uidFb) => <>{uidFb}<br /></>)}
                                </td>
                                <td className="text-center text-muted">
                                    {item.phones.map((phone) => <>{phone}<br /></>)}
                                </td>
                                <td className="text-center text-muted">
                                    {item.stkIds.map((stk) => <>{getBankName(stk.bankCode)} - {stk.stk} - {stk.name}<br /></>)}
                                </td>
                                <td className="text-center text-muted" style={{maxWidth: '500px'}}>{item.note}</td>
                            </tr>)}
                        </tbody>
                    </Table>
                </Row>}
            </ModalBody>
            <ModalFooter>
                <Button color="secondary" onClick={toggleUpdate}>Hủy</Button>
                <Button color="primary" className="me-1" onClick={handleUpdate} disabled={createLoading}>{ createLoading ? 'Đang lưu...' : 'Lưu'}</Button>
            </ModalFooter>
        </Modal>
        <Modal isOpen={deleteModal} toggle={toggleDelete}>
            <ModalHeader toggle={toggleDelete}>Xoá số điện thoại</ModalHeader>
            <ModalBody>
                Số điện thoại: {phone?.phone} <br />
                Note: {phone?.note} <br />
            </ModalBody>
            <ModalFooter>
                <Button color="secondary" onClick={toggleDelete}>Hủy</Button>
                <Button color="danger" className="me-1" onClick={handleDelete} disabled={createLoading}>{ createLoading ? 'Đang xoá...' : 'Xoá' }</Button>
            </ModalFooter>
        </Modal>    
        <SweetAlert title={error.message} show={error.status}
            type="error" onConfirm={() => setError({ status: false, message: '' })}/>
    </Card>)
};

export default PhoneTable;