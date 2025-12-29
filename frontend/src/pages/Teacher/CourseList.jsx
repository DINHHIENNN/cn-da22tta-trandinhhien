import React, { useEffect, useState } from "react";
import courseApi from "../../api/courseApi";

function CourseList() {
    const [courses, setCourses] = useState([]);

    useEffect(() => {
        const fetchCourses = async () => {
            const data = await courseApi.getPublicCourses();
            setCourses(data);
        };

        fetchCourses();
    }, []);

    return (
        <div>
            {courses.length === 0 ? (
                <p>Đang tải khóa học...</p>
            ) : (
                courses.map(course => (
                    <div key={course.id}>
                        <h3>{course.title}</h3>
                        <p>{course.description}</p>
                        <p>Level: {course.level}</p>
                    </div>
                ))
            )}
        </div>
    );
}

export default CourseList;