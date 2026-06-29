import { useEffect } from "react";
import * as React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom'
import { getDanceClassStudents } from "../../redux/danceClassRelated/danceClassHandle";
import { Alert, Paper, Box, Typography, ButtonGroup, Button, Popper, Grow, ClickAwayListener, MenuList, MenuItem, CircularProgress, Stack } from '@mui/material';
import { BlackButton, BlueButton} from "../../components/buttonStyles";
import TableTemplate from "../../components/TableTemplate";
import { KeyboardArrowDown, KeyboardArrowUp } from "@mui/icons-material";

const TeacherClassDetails = () => {
    const navigate = useNavigate()
    const dispatch = useDispatch();
    const { danceClassStudents, loading, error } = useSelector((state) => state.danceClass);

    const { currentUser } = useSelector((state) => state.user);
    const getId = (value) => {
        if (!value) return undefined;
        if (typeof value === "object") return value._id;
        return value;
    };
    const classID = getId(currentUser?.teachSclass);
    const subjectID = getId(currentUser?.teachSubject);

    useEffect(() => {
        if (!classID) return;
        dispatch(getDanceClassStudents(classID));
    }, [dispatch, classID])

    if (error) {
        console.log(error)
    }

    const studentColumns = [
        { id: 'name', label: 'Name', minWidth: 170 },
        { id: 'rollNum', label: 'Roll Number', minWidth: 100 },
    ]

    const studentRows = (Array.isArray(danceClassStudents) ? danceClassStudents : []).map((student) => {
        return {
            name: student.name,
            rollNum: student.rollNum,
            id: student._id,
        };
    })

    const StudentsButtonHaver = ({ row }) => {
        const options = ['Take Attendance', 'Provide Marks'];

        const [open, setOpen] = React.useState(false);
        const anchorRef = React.useRef(null);
        const [selectedIndex, setSelectedIndex] = React.useState(0);

        const handleClick = () => {
            console.info(`You clicked ${options[selectedIndex]}`);
            if (selectedIndex === 0) {
                handleAttendance();
            } else if (selectedIndex === 1) {
                handleMarks();
            }
        };

    const handleAttendance = () => {
            if (!subjectID) {
                return;
            }
            navigate(`/Teacher/class/student/attendance/${row.id}/${subjectID}`)
        }
        const handleMarks = () => {
            if (!subjectID) {
                return;
            }
            navigate(`/Teacher/class/student/marks/${row.id}/${subjectID}`)
        };

        const handleMenuItemClick = (event, index) => {
            setSelectedIndex(index);
            setOpen(false);
        };

        const handleToggle = () => {
            setOpen((prevOpen) => !prevOpen);
        };

        const handleClose = (event) => {
            if (anchorRef.current && anchorRef.current.contains(event.target)) {
                return;
            }

            setOpen(false);
        };
        return (
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ xs: "stretch", sm: "center" }}>
                <BlueButton
                    variant="contained"
                    onClick={() =>
                        navigate("/Teacher/class/student/" + row.id)
                    }
                >
                    View
                </BlueButton>
                <React.Fragment>
                    <ButtonGroup variant="contained" ref={anchorRef} aria-label="split button" fullWidth>
                        <Button onClick={handleClick} disabled={!subjectID}>{options[selectedIndex]}</Button>
                        <BlackButton
                            size="small"
                            aria-controls={open ? 'split-button-menu' : undefined}
                            aria-expanded={open ? 'true' : undefined}
                            aria-label="select merge strategy"
                            aria-haspopup="menu"
                            onClick={handleToggle}
                        >
                            {open ? <KeyboardArrowUp /> : <KeyboardArrowDown />}
                        </BlackButton>
                    </ButtonGroup>
                    <Popper
                        sx={{
                            zIndex: 1,
                        }}
                        open={open}
                        anchorEl={anchorRef.current}
                        role={undefined}
                        transition
                        disablePortal
                    >
                        {({ TransitionProps, placement }) => (
                            <Grow
                                {...TransitionProps}
                                style={{
                                    transformOrigin:
                                        placement === 'bottom' ? 'center top' : 'center bottom',
                                }}
                            >
                                <Paper>
                                    <ClickAwayListener onClickAway={handleClose}>
                                        <MenuList id="split-button-menu" autoFocusItem>
                                            {options.map((option, index) => (
                                                <MenuItem
                                                    key={option}
                                                    disabled={index === 2}
                                                    selected={index === selectedIndex}
                                                    onClick={(event) => handleMenuItemClick(event, index)}
                                                >
                                                    {option}
                                                </MenuItem>
                                            ))}
                                        </MenuList>
                                    </ClickAwayListener>
                                </Paper>
                            </Grow>
                        )}
                    </Popper>
                </React.Fragment>
            </Stack>
        );
    };

    return (
        <Box sx={{ width: '100%', maxWidth: '100%', p: { xs: 1, sm: 3 } }}>
            {loading ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 3 }}>
                    <CircularProgress size={22} />
                    <Typography variant="body2">Loading class students...</Typography>
                </Box>
            ) : (
                <Stack spacing={2}>
                    <Typography variant="h4" align="center" gutterBottom sx={{ fontSize: { xs: '1.5rem', sm: '2.125rem' } }}>
                        Class Details
                    </Typography>
                    {!classID && (
                        <Alert severity="warning">
                            当前老师账号没有分配班级，请先补齐老师班级信息。
                        </Alert>
                    )}
                    {error && (
                        <Alert severity="error">
                            班级数据加载失败：{String(error)}
                        </Alert>
                    )}
                    {!subjectID && (
                        <Alert severity="warning">
                            当前老师账号没有配置科目，暂时不能使用 Take Attendance / Provide Marks。
                        </Alert>
                    )}
                    <Paper sx={{ width: '100%', overflowX: 'auto', p: { xs: 1.5, sm: 2 } }}>
                        <Typography variant="h5" gutterBottom sx={{ fontSize: { xs: '1.15rem', sm: '1.5rem' } }}>
                            Students List:
                        </Typography>

                        {Array.isArray(danceClassStudents) && danceClassStudents.length > 0 ? (
                            <Box sx={{ minWidth: { xs: 560, sm: 'auto' } }}>
                                <TableTemplate buttonHaver={StudentsButtonHaver} columns={studentColumns} rows={studentRows} />
                            </Box>
                        ) : (
                            <Box sx={{ display: 'flex', justifyContent: { xs: 'flex-start', sm: 'flex-end' }, marginTop: '16px' }}>
                                No Students Found
                            </Box>
                        )}
                    </Paper>
                </Stack>
            )}
        </Box>
    );
};

export default TeacherClassDetails;
