# HiveMind

An intelligent tutoring system for **IT forensics**, specifically the *Windows registry*, built for the seminar Intelligent Tutoring Systems.

HiveMind is intended for Computer Science students with no background in forensics. Basic CS knowledge is assumed. As Windows is the most common operating system for desktop users, its registry acts as a record of most user activity and is therefore a core part of IT forensics.

While reading about forensics is useful, learning by doing is more effective. HiveMind enables students to work through small investigative cases, helping them to avoid common errors such as searching the wrong hive or overlooking decoys.

After completing HiveMind, a student should be able to:

- read and convert timestamp formats found in Windows evidence.
- identify user activity in the relevant registry hive and key;
- combine these two skills to assign dates to events such as a program run or a USB connection.

## Skills

| Skill | What students learn |
|---|---|
| Timestamps | Identifying and converting the timestamp formats found in Windows evidence |
| Registry artifacts | Browsing the registry to find the correct hive and key for user activity |

Combined exercises only unlock once both skills are mastered.

## Example exercise

> During a raid on the home of the laptop owner, the team found a USB stick containing stolen company documents. Before you can link the stick to the laptop, you must prove that it was connected to the laptop at some point. 

The student uses an emulated registry browser with the laptop's `SYSTEM`, `SOFTWARE` and `NTUSER.dat` hives to find and submit the key for the seized stick. Under `USBSTOR` there is a decoy stick of the same model with a different serial number.

## Architecture

HiveMind follows the classic four-component ITS architecture by Nwana, 1990:

- **Domain model:** 
  - Skills: Timestamps, Registry artifacts
  - Tasks per skill + combined tasks
  - Q-matrix and prerequisites
  - Solutions and known errors
  - Emulated registry hives via JSON
- **Learner model:** 
  - Mastery estimate per skill (PFA)
  - Error history
  - Attempts, hints and time per task
- **Pedagogical model:**
  - Task selection (outer loop)
  - Feedback and hints (inner loop)
- **User interface:** 
  - Case and evidence panel
  - Custom registry browser
  - Answer input and submit
  - Feedback/hint area
  - Progress Display + next question
  - Hidden timer