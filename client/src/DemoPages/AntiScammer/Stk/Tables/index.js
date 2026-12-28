import { useCallback } from "react";
import { useState } from "react";
import Loader from "react-loaders";
import { Combobox } from "react-widgets/cjs";
import Select from "react-select";
import { Button, Card, CardFooter, CardHeader, Col, Input, Label, Modal, ModalBody, ModalFooter, ModalHeader, Row, Table } from "reactstrap";
import { createStkService, deleteStkService, fetchStksService, updateStkService } from "../../../../antiScammerServices/stkService";
import { useEffect } from "react";
import SweetAlert from 'react-bootstrap-sweetalert';
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPen, faPlus, faTrash } from "@fortawesome/free-solid-svg-icons";
import PaginationTable from "../../../Transactions/Tables/PaginationTable";
import { fetchBankApi } from "../../../../services/bankApiService";

const StkTable = () => {
    const [loading, setLoading] = useState(false);
    const [createLoading, setCreateLoading] = useState(false);
    const [stks, setStks] = useState({
        docs: [],
    });
    const [stk, setStk] = useState(null);
    const [banks, setBanks] = useState([]);
    const [createModal, setCreateModal] = useState(false);
    const [updateModal, setUpdateModal] = useState(false);
    const [deleteModal, setDeleteModal] = useState(false);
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
        bankCode: '',
        stk: '',
        name: '',
        note: '',
        messengerId: ''
    });
    const [updateInput, setUpdateInput] = useState({
        bankCode: '',
        stk: '',
        name: '',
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

    const getStks = useCallback(async () => {
        try {
            if (!filters.search) setLoading(true);
            const response = await fetchStksService(filters);
            setStks(response.data);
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
        getStks();
        getBanks();
    }, [getStks, getBanks]);

    const handleCreate = async () => {
        try {
            setCreateLoading(true);
            await createStkService(createInput);
            await getStks();
            setCreateInput({
                bankCode: '',
                stk: '',
                name: '',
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
            await updateStkService(stk._id, updateInput);
            await getStks();
            setUpdateInput({
                bankCode: '',
                stk: '',
                name: '',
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
            await deleteStkService(stk._id);
            await getStks();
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

    const getBankName = (code) => {
        const bank = banks.find(b => b.bankCode === code);
        return bank ? bank.bankName : code;
    };

    return (<Card className="main-card mb-3">
        {loading ? (
            <div className="loader-wrapper d-flex justify-content-center align-items-center w-100 mt-5">
                <Loader type="ball-spin-fade-loader" />
            </div>
        ) : ( <>
            
            <CardHeader className="mt-2" style={{borderBottom: 'none', zIndex: 4}}>
                <div style={{textTransform: 'none', fontWeight: 'normal'}}  onKeyDown={(e) => e.key === "Enter" && !createLoading && handleCreate()}>
                    <div className="me-2" style={{display: 'inline-block', width: '162px'}}>
                        <Select
                            value={banks
                                .map(bank => ({ value: bank.bankCode, label: bank.bankName }))
                                .find(option => option.value === createInput.bankCode) || null}
                            onChange={selected => {
                                    setCreateInput(prev => ({ ...prev, bankCode: selected.value }));
                                }
                            }
                            options={banks.map(bank => ({
                                value: bank.bankCode,
                                label: bank.bankName
                            }))}
                            placeholder="Chọn ngân hàng"
                        />
                    </div>
                    <div className="me-2" style={{display: 'inline-block'}}>
                        <Input  
                            type="text" 
                            name="stk" 
                            id="stk"    
                            value={createInput.stk} 
                            onChange={(e) => {
                                const filtered = e.target.value.replace(/[^a-zA-Z0-9]/g, '');
                                setCreateInput((prev) => ({ ...prev, stk: filtered }));
                            }}
                            placeholder="Số tài khoản"
                        />  
                    </div>
                    <div className="me-2" style={{display: 'inline-block'}}>
                        <Input  
                            type="text" 
                            name="name" 
                            id="name"    
                            value={createInput.name}    
                            onChange={(e) => setCreateInput((prev) => ({ ...prev, name: e.target.value }))}
                            placeholder="Tên chủ TK"
                        />  
                    </div>
                    <div className="me-2" style={{display: 'inline-block'}}>
                        <Input  
                            type="text" 
                            name="note" 
                            id="note"    
                            value={createInput.note}    
                            onChange={(e) => setCreateInput((prev) => ({ ...prev, note: e.target.value }))}
                            placeholder="Ghi chú"
                        />  
                    </div>
                    <div className="me-2" style={{display: 'inline-block'}}>
                        <Input
                            type="text"
                            name="messengerId"
                            value={createInput.messengerId}
                            placeholder="Messenger ID"
                            onChange={(e) => {
                                const value = e.target.value;
                                const match = value.match(/(\d+)/);
                                setCreateInput((prev) => ({ ...prev, messengerId: match ? match[0] : '' }));
                            }}
                        />
                    </div>
                    <div style={{display: 'inline-block'}}>
                        <Button color="info" className="me-1 al-min-width-max-content" style={{minWidth: 'max-content', textTransform: 'none'}} onClick={handleCreate} disabled={createLoading}>
                            <FontAwesomeIcon icon={faPlus}></FontAwesomeIcon>
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardHeader>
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
                        onKeyDown={(e) => e.key === "Enter" && getStks()}
                    />
                </div> 
            </CardHeader>
            <Table responsive hover striped borderless className="align-middle mb-0">
                <thead>
                    <tr>
                        <th className="text-center">Ngân hàng</th>
                        <th className="text-center">STK</th>
                        <th className="text-center">Tên chủ TK</th>
                        <th className="text-center">Messenger ID</th>
                        <th className="text-center">Ghi chú</th>
                        <th className="text-center">#</th>
                    </tr>
                </thead>
                <tbody>
                    {stks.docs.map((item) => <tr>
                        <td className="text-center text-muted">{getBankName(item.bankCode)}</td>
                        <td className="text-center text-muted">{item.stk}</td>
                        <td className="text-center text-muted">{item.name}</td>
                        <td className="text-center text-muted">{item.messengerId}</td>
                        <td className="text-center text-muted" style={{maxWidth: '500px'}}>{item.note}</td>
                        <td className="text-center">
                            <button 
                                className="btn btn-sm btn-info me-1 mb-1" 
                                data-tooltip-id="my-tooltip" 
                                data-tooltip-content="Chỉnh sửa"
                                onClick={() => {
                                    setStk(item);
                                    setUpdateInput({
                                        bankCode: item.bankCode,
                                        stk: item.stk,
                                        name: item.name,
                                        note: item.note,
                                        messengerId: item.messengerId
                                    });
                                    setUpdateModal(true);
                                }}
                            >
                                <FontAwesomeIcon icon={faPen}></FontAwesomeIcon>
                            </button>
                            <button className="btn btn-sm btn-danger me-1 mb-1" data-tooltip-id="my-tooltip" data-tooltip-content="Xóa" onClick={() => { setStk(item);setDeleteModal(true)}}>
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
                            totalPages={stks.totalPages}
                            currentPage={stks.page}
                            hasPrevPage={stks.hasPrevPage}
                            hasNextPage={stks.hasNextPage}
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
            <ModalHeader toggle={toggleCreate}>Thêm stk</ModalHeader>
            <ModalBody className="p-4" onKeyDown={(e) => e.key === "Enter" && !createLoading && handleCreate()}>
                <Row className="mb-4">
                    <Col md={3}>
                        <Label>Ngân hàng</Label>
                    </Col>
                    <Col md={9}>
                        <Select
                            value={banks
                                .map(bank => ({ value: bank.bankCode, label: bank.bankName }))
                                .find(option => option.value === createInput.bankCode) || null}
                            onChange={selected => {
                                    setCreateInput(prev => ({ ...prev, bankCode: selected.value }));
                                }
                            }
                            options={banks.map(bank => ({
                                value: bank.bankCode,
                                label: bank.bankName
                            }))}
                            placeholder="Chọn ngân hàng"
                        />
                    </Col>
                </Row>
                <Row className="mb-4">
                    <Col md={3}>    
                        <Label>STK</Label>  
                    </Col>  
                    <Col md={9}>    
                        <Input  
                            type="text" 
                            name="stk" 
                            id="stk"    
                            value={createInput.stk} 
                            onChange={(e) => {
                                const filtered = e.target.value.replace(/[^a-zA-Z0-9]/g, '');
                                setCreateInput((prev) => ({ ...prev, stk: filtered }));
                            }}
                        />  
                    </Col>  
                </Row>
                <Row className="mb-4">    
                    <Col md={3}>    
                        <Label>Tên chủ TK</Label>    
                    </Col>    
                    <Col md={9}>    
                        <Input  
                            type="text" 
                            name="name" 
                            id="name"    
                            value={createInput.name}    
                            onChange={(e) => setCreateInput((prev) => ({ ...prev, name: e.target.value }))}
                        />    
                    </Col>    
                </Row> 
                <Row className="mb-4">    
                    <Col md={3}>    
                        <Label>Messenger ID</Label>    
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
            <ModalHeader toggle={toggleUpdate}>Sửa stk</ModalHeader>
            <ModalBody className="p-4" onKeyDown={(e) => e.key === "Enter" && !createLoading && handleUpdate()}>
                <Row className="mb-4">
                    <Col md={3}>
                        <Label>Ngân hàng</Label>
                    </Col>
                    <Col md={9}>
                        <Select
                            value={banks
                                .map(bank => ({ value: bank.bankCode, label: bank.bankName }))
                                .find(option => option.value === updateInput.bankCode) || null}
                            onChange={selected => {
                                    setUpdateInput(prev => ({ ...prev, bankCode: selected.value }));
                                }
                            }
                            options={banks.map(bank => ({
                                value: bank.bankCode,
                                label: bank.bankName
                            }))}
                            placeholder="Chọn ngân hàng"
                        />
                    </Col>
                </Row>
                <Row className="mb-4">    
                    <Col md={3}>    
                        <Label>STK</Label>    
                    </Col>    
                    <Col md={9}>    
                        <Input  
                            type="text" 
                            name="stk"  
                            id="stk"        
                            value={updateInput.stk} 
                            onChange={(e) => {
                                const filtered = e.target.value.replace(/[^a-zA-Z0-9]/g, '');
                                setUpdateInput((prev) => ({ ...prev, stk: filtered }));
                            }}  
                        />    
                    </Col>    
                </Row> 
                <Row className="mb-4">    
                    <Col md={3}>    
                        <Label>Tên chủ TK</Label>    
                    </Col>    
                    <Col md={9}>    
                        <Input  
                            type="text" 
                            name="name" 
                            id="name"    
                            value={updateInput.name}    
                            onChange={(e) => setUpdateInput((prev) => ({ ...prev, name: e.target.value }))}
                        />    
                    </Col>    
                </Row>
                <Row className="mb-4">    
                    <Col md={3}>    
                        <Label>Messenger ID</Label>    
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
                {stk && stk.scammers.length > 0 && <Row className="mb-4">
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
                            {stk?.scammers.map((item) => <tr>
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
            <ModalHeader toggle={toggleDelete}>Xoá stk</ModalHeader>
            <ModalBody>
                Ngân hàng: {getBankName(stk?.bankCode)} <br />
                STK: {stk?.stk} <br />
                Tên chủ TK: {stk?.name} <br />
                Note: {stk?.note} <br />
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

export default StkTable;