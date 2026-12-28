import { useCallback } from "react";
import { useState } from "react";
import Loader from "react-loaders";
import { Combobox } from "react-widgets/cjs";
import { Button, Card, CardFooter, CardHeader, Col, Input, InputGroup, Label, Modal, ModalBody, ModalFooter, ModalHeader, Row, Table } from "reactstrap";
import { createFbService, deleteFbService, fetchFbsService, updateFbService } from "../../../../antiScammerServices/fbService";
import { useEffect } from "react";
import SweetAlert from 'react-bootstrap-sweetalert';
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPen, faPlus, faTrash } from "@fortawesome/free-solid-svg-icons";
import PaginationTable from "../../../Transactions/Tables/PaginationTable";
import { checkUID } from "../../../../services/getInfoService";
import { fetchBankApi } from "../../../../services/bankApiService";

const FbTable = () => {
    const [loading, setLoading] = useState(false);
    const [createLoading, setCreateLoading] = useState(false);
    const [fbs, setFbs] = useState({
        docs: [],
    });
    const [link, setLink] = useState('');
    const [fb, setFb] = useState(null);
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
        uid: '',
        note: '',
        messengerId: ''
    });
    const [updateInput, setUpdateInput] = useState({
        uid: '',
        note: '',
        messengerId: ''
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

    const getFbs = useCallback(async () => {
        try {
            if (!filters.search) setLoading(true);
            const response = await fetchFbsService(filters);
            setFbs(response.data);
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
        getFbs();
        getBanks();
    }, [getFbs, getBanks]);

    const getBankName = (code) => {
        const bank = banks.find(b => b.bankCode === code);
        return bank ? bank.bankName : code;
    };

    const handleCreate = async () => {
        try {
            setCreateLoading(true);
            await createFbService({
                uids: createInput.uid.split('\n'),
                note: createInput.note,
                messengerId: createInput.messengerId
            });
            await getFbs();
            setCreateInput({
                uid: '',
                note: '',
                messengerId: ''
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
            await updateFbService(fb._id, updateInput);
            await getFbs();
            setUpdateInput({
                uid: '',
                note: '',
                messengerId: ''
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
            await deleteFbService(fb._id);
            await getFbs();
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

    const checkUIDFacebook = async () => {
        try {
            setCreateLoading(true);
            const data = await checkUID({ link })
            const isNewline = createInput.uid.endsWith('\n') || createInput.uid.endsWith('\r\n');
            if (!isNewline) setCreateInput({ ...createInput, uid: createInput.uid + '\n' });
            if (data.data.id) {
                setCreateInput({ ...createInput, uid: createInput.uid + data.data.id + '\n' });
            } else {
                setCreateInput({ ...createInput, uid: createInput.uid + link + '\n' });
            }
            setLink('');
            setCreateLoading(false);
        } catch (error) {
            console.log(error);
            setCreateLoading(false);
        }
    }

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
                        onKeyDown={(e) => e.key === "Enter" && getFbs()}
                    />
                </div> 
            </CardHeader>
            <Table responsive hover striped borderless className="align-middle mb-0">
                <thead>
                    <tr>
                        <th className="text-center">UID</th>
                        <th className="text-center">Messenger ID</th>
                        <th className="text-center">Ghi chú</th>
                        <th className="text-center">#</th>
                    </tr>
                </thead>
                <tbody>
                    {fbs.docs.map((item) => <tr>
                        <td className="text-center text-muted">{item.uid}</td>
                        <td className="text-center text-muted">{item.messengerId}</td>
                        <td className="text-center text-muted" style={{maxWidth: '500px'}}>{item.note}</td>
                        <td className="text-center">
                            <button 
                                className="btn btn-sm btn-info me-1 mb-1" 
                                data-tooltip-id="my-tooltip" 
                                data-tooltip-content="Chỉnh sửa"
                                onClick={() => {
                                    setFb(item);
                                    setUpdateInput({
                                        uid: item.uid,
                                        note: item.note,
                                        messengerId: item.messengerId
                                    });
                                    setUpdateModal(true);
                                }}
                            >
                                <FontAwesomeIcon icon={faPen}></FontAwesomeIcon>
                            </button>
                            <button className="btn btn-sm btn-danger me-1 mb-1" data-tooltip-id="my-tooltip" data-tooltip-content="Xóa" onClick={() => { setFb(item);setDeleteModal(true)}}>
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
                            totalPages={fbs.totalPages}
                            currentPage={fbs.page}
                            hasPrevPage={fbs.hasPrevPage}
                            hasNextPage={fbs.hasNextPage}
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
            <ModalHeader toggle={toggleCreate}>Thêm fb</ModalHeader>
            <ModalBody className="p-4" onKeyDown={(e) => e.key === "Enter" && !createLoading && handleCreate()}>
                <Row className="mb-4">
                    <Col md={3}>
                        <Label>Link Facebook</Label>
                    </Col>
                    <Col md={9}>
                        <InputGroup>
                            <Input
                                type="text"
                                name="link"
                                value={link}
                                onChange={(e) => {
                                    setLink(e.target.value.trim());
                                }}
                                onKeyDown={(e) => {
                                    e.stopPropagation();
                                    if (e.key === "Enter" && !createLoading) {
                                        checkUIDFacebook();
                                    }
                                }}
                            />
                            <button className="input-group-text" disabled={createLoading} onClick={checkUIDFacebook}>
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    height={19}
                                    viewBox="0 0 56 56"
                                    width={19}
                                    fill="#545cd8"
                                >
                                    <path d="m47.7928 9.5547c-1.2187 0-2.0859.8437-2.0859 2.0625 0 .8438.0469 1.5938.0469 2.7187 0 8.6953-3 12.2344-11.625 12.2344h-16.1485l-5.7656.3516 7.8985-7.2422 5.2031-5.2969c.375-.375.5859-.914.5859-1.4766 0-1.1718-.914-2.0156-2.0625-2.0156-.5625 0-1.0547.1875-1.5234.6328l-15.586 15.5625c-.4687.4453-.7265 1.0078-.7265 1.5703 0 .586.2578 1.125.7265 1.5938l15.5157 15.4922c.539.4922 1.0312.7031 1.5937.7031 1.1485 0 2.0625-.8437 2.0625-2.0156 0-.5625-.2109-1.1016-.5859-1.5l-5.2031-5.2969-7.875-7.1953 5.7421.3281h16.3594c11.1328 0 15.6565-4.875 15.6565-16.2187 0-1.3828-.047-2.5313-.1877-3.2578-.2112-.9376-.7733-1.7344-2.0157-1.7344z" />
                                </svg>
                            </button>
                        </InputGroup>
                    </Col>
                </Row>
                <Row className="mb-4">
                    <Col md={3}>
                        <Label>UID (Ngăn cách bằng dấu xuống dòng)</Label>
                    </Col>
                    <Col md={9}>
                        <textarea
                            className="form-control"
                            name="uid"
                            id="uid"
                            rows={5}
                            value={createInput.uid}
                            onChange={(e) => {
                                const value = e.target.value;
                                const match = value.match(/[\d\n]+/g);
                                setCreateInput((prev) => ({ ...prev, uid: match ? match[0] : '' }));
                            }}
                            onKeyDown={(e) => e.key === "Enter" && e.stopPropagation()}
                        />
                    </Col>
                </Row>
                <Row className="mb-4">
                    <Col md={3}>
                        <Label>Messenger Id</Label>
                    </Col>
                    <Col md={9}>
                        <Input
                            type="text"
                            name="messengerId"
                            value={createInput.messengerId}
                            onChange={(e) => {
                                const value = e.target.value;
                                const match = value.match(/(\d+)/);
                                setCreateInput((prev) => ({ ...prev, messengerId: match ? match[0] : '' }));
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
            <ModalHeader toggle={toggleUpdate}>Sửa fb</ModalHeader>
            <ModalBody className="p-4" onKeyDown={(e) => e.key === "Enter" && !createLoading && handleUpdate()}>
                <Row className="mb-4">
                    <Col md={3}>
                        <Label>UID</Label>
                    </Col>
                    <Col md={9}>
                        <Input
                            type="text"
                            name="uid"
                            value={updateInput.uid}
                            onChange={(e) => {
                                const value = e.target.value;
                                const match = value.match(/(\d+)/);
                                setUpdateInput((prev) => ({ ...prev, uid: match ? match[0] : '' }));
                            }}
                        />
                    </Col>
                </Row>
                <Row className="mb-4">
                    <Col md={3}>
                        <Label>Messenger Id</Label>
                    </Col>
                    <Col md={9}>
                        <Input
                            type="text"
                            name="messengerId"
                            value={updateInput.messengerId}
                            onChange={(e) => {
                                const value = e.target.value;
                                const match = value.match(/(\d+)/);
                                setUpdateInput((prev) => ({ ...prev, messengerId: match ? match[0] : '' }));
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
                {fb && fb.scammers.length > 0 && <Row className="mb-4">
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
                            {fb?.scammers.map((item) => <tr>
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
            <ModalHeader toggle={toggleDelete}>Xoá fb</ModalHeader>
            <ModalBody>
                UID: {fb?.uid} <br />
                Note: {fb?.note} <br />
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

export default FbTable;