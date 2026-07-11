import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { getUserDetails } from '../../redux/userRelated/userHandle';
import { useNavigate, useParams } from 'react-router-dom'
import { Box, Button, Collapse, Paper, Table, TableBody, TableHead, Typography } from '@mui/material';
import { KeyboardArrowDown, KeyboardArrowUp } from '@mui/icons-material';
import { calculateOverallAttendancePercentage, calculateSubjectAttendancePercentage, groupAttendanceBySubject } from '../../components/attendanceCalculator';
import CustomPieChart from '../../components/CustomPieChart'
import { PurpleButton } from '../../components/buttonStyles';
import { StyledTableCell, StyledTableRow } from '../../components/styles';
import {
    teacherMobileContextCapsuleSx,
    teacherMobilePrimaryButtonSx,
    teacherMobileSecondaryButtonSx,
    teacherMobileTokens,
} from './TeacherMobileShell';

const TeacherViewStudent = () => {

    const navigate = useNavigate()
    const params = useParams()
    const dispatch = useDispatch();
    const { currentUser, userDetails, response, loading, error } = useSelector((state) => state.user);

    const address = "Student"
    const studentID = params.id
    const teachSubject = currentUser.teachSubject?.subName
    const teachSubjectID = currentUser.teachSubject?._id

    useEffect(() => {
        dispatch(getUserDetails(studentID, address));
    }, [dispatch, studentID]);

    if (response) { console.log(response) }
    else if (error) { console.log(error) }

    const [sclassName, setSclassName] = useState('');
    const [studentSchool, setStudentSchool] = useState('');
    const [subjectMarks, setSubjectMarks] = useState('');
    const [subjectAttendance, setSubjectAttendance] = useState([]);

    const [openStates, setOpenStates] = useState({});

    const handleOpen = (subId) => {
        setOpenStates((prevState) => ({
            ...prevState,
            [subId]: !prevState[subId],
        }));
    };

    useEffect(() => {
        if (userDetails) {
            setSclassName(userDetails.sclassName || '');
            setStudentSchool(userDetails.school || '');
            setSubjectMarks(userDetails.examResult || '');
            setSubjectAttendance(userDetails.attendance || []);
        }
    }, [userDetails]);

    const overallAttendancePercentage = calculateOverallAttendancePercentage(subjectAttendance);
    const overallAbsentPercentage = 100 - overallAttendancePercentage;

    const chartData = [
        { name: '出勤', value: overallAttendancePercentage },
        { name: '缺勤', value: overallAbsentPercentage }
    ];

    return (
        <Box sx={styles.page}>
            <Box sx={{ mb: 1.5 }}>
                <Box component="span" sx={teacherMobileContextCapsuleSx}>学生资料</Box>
                <Typography variant="h5" sx={{ mt: 1.25, fontWeight: 800 }}>学生成长与出勤</Typography>
            </Box>
            {loading
                ?
                <Paper sx={styles.card}>
                    <Typography sx={{ color: teacherMobileTokens.colors.muted }}>正在同步学生资料…</Typography>
                </Paper>
                :
                <Paper sx={styles.card}>
                    姓名：{userDetails.name}
                    <br />
                    学号：{userDetails.rollNum}
                    <br />
                    班级：{sclassName.sclassName}
                    <br />
                    学校：{studentSchool.schoolName}
                    <br /><br />

                    <h3>出勤记录</h3>
                    {subjectAttendance && Array.isArray(subjectAttendance) && subjectAttendance.length > 0
                        ? <>
                            {Object.entries(groupAttendanceBySubject(subjectAttendance)).map(([subName, { present, allData, subId, sessions }], index) => {
                                if (subName === teachSubject) {
                                    const subjectAttendancePercentage = calculateSubjectAttendancePercentage(present, sessions);

                                    return (
                                        <Table key={index}>
                                            <TableHead>
                                                <StyledTableRow>
                                                        <StyledTableCell>课程</StyledTableCell>
                                                        <StyledTableCell>出勤</StyledTableCell>
                                                        <StyledTableCell>总课次</StyledTableCell>
                                                        <StyledTableCell>出勤率</StyledTableCell>
                                                        <StyledTableCell align="center">操作</StyledTableCell>
                                                </StyledTableRow>
                                            </TableHead>

                                            <TableBody>
                                                <StyledTableRow>
                                                    <StyledTableCell>{subName}</StyledTableCell>
                                                    <StyledTableCell>{present}</StyledTableCell>
                                                    <StyledTableCell>{sessions}</StyledTableCell>
                                                    <StyledTableCell>{subjectAttendancePercentage}%</StyledTableCell>
                                                    <StyledTableCell align="center">
                                                        <Button variant="contained" sx={teacherMobileSecondaryButtonSx} onClick={() => handleOpen(subId)}>
                                                        {openStates[subId] ? <KeyboardArrowUp /> : <KeyboardArrowDown />}详情
                                                        </Button>
                                                    </StyledTableCell>
                                                </StyledTableRow>
                                                <StyledTableRow>
                                                    <StyledTableCell style={{ paddingBottom: 0, paddingTop: 0 }} colSpan={6}>
                                                        <Collapse in={openStates[subId]} timeout="auto" unmountOnExit>
                                                            <Box sx={{ margin: 1 }}>
                                                                <Typography variant="h6" gutterBottom component="div">
                                                                    出勤详情
                                                                </Typography>
                                                                <Table size="small" aria-label="出勤记录">
                                                                    <TableHead>
                                                                        <StyledTableRow>
                                                                        <StyledTableCell>日期</StyledTableCell>
                                                                        <StyledTableCell align="right">状态</StyledTableCell>
                                                                        </StyledTableRow>
                                                                    </TableHead>
                                                                    <TableBody>
                                                                        {allData.map((data, index) => {
                                                                            const date = new Date(data.date);
                                                                            const dateString = date.toString() !== "Invalid Date" ? date.toISOString().substring(0, 10) : "Invalid Date";
                                                                            return (
                                                                                <StyledTableRow key={index}>
                                                                                    <StyledTableCell component="th" scope="row">
                                                                                        {dateString}
                                                                                    </StyledTableCell>
                                                                                    <StyledTableCell align="right">{data.status}</StyledTableCell>
                                                                                </StyledTableRow>
                                                                            );
                                                                        })}
                                                                    </TableBody>
                                                                </Table>
                                                            </Box>
                                                        </Collapse>
                                                    </StyledTableCell>
                                                </StyledTableRow>
                                            </TableBody>
                                        </Table>
                                    )
                                }
                                else {
                                    return null
                                }
                            })}
                            <div>
                                总体出勤率：{overallAttendancePercentage.toFixed(2)}%
                            </div>

                            <CustomPieChart data={chartData} />
                        </>
                        : <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted, py: 1.5 }}>暂无出勤记录</Typography>}
                    <br /><br />
                    <Button
                        variant="contained"
                        sx={teacherMobilePrimaryButtonSx}
                        onClick={() =>
                            navigate(
                                `/Teacher/class/student/attendance/${studentID}/${teachSubjectID}`
                            )
                        }
                    >
                        添加出勤记录
                    </Button>
                    <br /><br /><br />
                    <h3>课程成绩</h3>

                    {subjectMarks && Array.isArray(subjectMarks) && subjectMarks.length > 0
                        ? <>
                            {subjectMarks.map((result, index) => {
                                if (result.subName.subName === teachSubject) {
                                    return (
                                        <Table key={index}>
                                            <TableHead>
                                                <StyledTableRow>
                                                        <StyledTableCell>课程</StyledTableCell>
                                                        <StyledTableCell>成绩</StyledTableCell>
                                                </StyledTableRow>
                                            </TableHead>
                                            <TableBody>
                                                <StyledTableRow>
                                                    <StyledTableCell>{result.subName.subName}</StyledTableCell>
                                                    <StyledTableCell>{result.marksObtained}</StyledTableCell>
                                                </StyledTableRow>
                                            </TableBody>
                                        </Table>
                                    )
                                }
                                else if (!result.subName || !result.marksObtained) {
                                    return null;
                                }
                                return null
                            })}
                        </>
                        : <Typography variant="body2" sx={{ color: teacherMobileTokens.colors.muted, py: 1.5 }}>暂无课程成绩</Typography>}
                    <PurpleButton variant="contained" sx={teacherMobilePrimaryButtonSx}
                        onClick={() =>
                            navigate(
                                `/Teacher/class/student/marks/${studentID}/${teachSubjectID}`
                            )}>
                        添加成绩
                    </PurpleButton>
                    <br /><br /><br />
                </Paper>
            }
        </Box>
    )
}

const styles = {
    page: {
        width: '100%',
        maxWidth: 820,
        mx: 'auto',
        p: { xs: 1.5, sm: 3 },
        pb: { xs: 10, sm: 4 },
        color: teacherMobileTokens.colors.ink,
    },
    card: {
        p: { xs: 1.5, sm: 2.5 },
        borderRadius: `${teacherMobileTokens.radius.card}px`,
        bgcolor: teacherMobileTokens.colors.surface,
        boxShadow: teacherMobileTokens.shadow,
        overflowX: 'auto',
    },
};

export default TeacherViewStudent
