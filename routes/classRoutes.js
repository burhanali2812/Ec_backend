const express = require("express");
const Class = require("../modals/Class");
const authMiddleWare = require("../authMiddleWare");
const router = express.Router();
const Course = require("../modals/Course");

router.post("/addClass", authMiddleWare, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
        message: "Unauthorized, You cannot add classes",
        success: false,
    });
  }
    const { name, description} = req.body;
    const newClass = new Class({ name, description, institution: req.user.institution._id , createdBy: req.user.id });
    await newClass.save();

    return res.status(201).json({
        message: "Class added successfully",
        success: true,
        data: newClass,
    });
});

router.get("/getClasses", authMiddleWare, async (req, res) => {
    try {
        const classes = await Class.find({ institution: req.user.institution._id }).populate("institution", "name");
        return res.status(200).json({
            message: "Classes fetched successfully",
            success: true,
            data: classes,
        });
    }
    catch (error) {
        return res.status(500).json({
            message: "Error fetching classes",
            success: false,
            error: error.message,
        });
    }
});

router.put("/updateClass/:classId", authMiddleWare, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
        message: "Unauthorized, You cannot update classes",
        success: false,
    });
  }
    const { classId } = req.params;
    const { name, description } = req.body;

    try {
        const updatedClass = await Class.findByIdAndUpdate(
            classId,
            { institution: req.user.institution._id },
            { name, description },
            { new: true }
        );

        if (!updatedClass) {
            return res.status(404).json({
                message: "Class not found",
                success: false,
            });
        }
        return res.status(200).json({
            message: "Class updated successfully",
            success: true,
            data: updatedClass,
        });
    }
    catch (error) {
        return res.status(500).json({
            message: "Error updating class",
            success: false,
            error: error.message,
        });
    }
});

router.delete("/deleteClass/:classId", authMiddleWare, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
        message: "Unauthorized, You cannot delete classes",
        success: false,
    });
  }
    const { classId } = req.params;
        const deletedClass = await Class.findByIdAndDelete(classId);
        if (!deletedClass) {
            return res.status(404).json({
                message: "Class not found",
                success: false,
            });
        }
        return res.status(200).json({
            message: "Class deleted successfully",
            success: true,
            data: deletedClass,
        });
});

//get classe s for a teacher
router.get("/myClasses", authMiddleWare, async (req, res) => {
  if (req.user.role !== "teacher") {
    return res.status(403).json({
      message: "Unauthorized, You cannot view classes",
      success: false,
    });
  }

  const { courseId } = req.query;

  if (!courseId) {
    return res.status(400).json({
      message: "courseId is required",
      success: false,
    });
  }

  try {
    const courses = await Course.find({
      _id: courseId,
      "assignments.teacher": req.user.id,
    }).populate("assignments.targetClasses");

    // Only pull targetClasses from assignments that belong to THIS teacher,
    // not every assignment on the course.
    const classes = courses.flatMap((course) =>
      course.assignments
        .filter((a) => a.teacher.toString() === req.user.id.toString())
        .flatMap((a) => a.targetClasses)
    );

    return res.status(200).json({
      message: "Classes fetched successfully",
      success: true,
      data: classes,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error fetching classes",
      success: false,
      error: error.message,
    });
  }
});
module.exports = router;