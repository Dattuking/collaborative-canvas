🖌️ Real-Time Collaborative Drawing Canvas

A multi-user, real-time drawing application built using HTML5 Canvas, Vanilla JavaScript, and Node.js WebSockets (Socket.io).
Multiple users can draw simultaneously on the same shared canvas — with smooth synchronization, global undo/redo, and user presence indicators.

🚀 Features
    🎨 Drawing Tools
    -> Brush and Eraser with adjustable stroke width
    -> Color picker for custom brush colors
    -> Smooth stroke interpolation for natural drawing

    🔄 Real-Time Collaboration
    -> See other users’ drawings in real time
    -> Each user has a unique color and name
    -> Cursors of other users are visible during drawing

    🧠 Advanced Functionality
    -> Global Undo/Redo — every change affects all connected users
    -> Conflict Resolution — consistent global canvas state via server-authoritative log
    -> Late Join Sync — new users instantly receive the full canvas state
    -> Optimized Drawing — throttled event streaming and batched updates

    💪 Optional Enhancements
    -> Room-based collaboration
    -> Drawing persistence (via snapshot and replay)
    -> Mobile touch support
    -> Performance metrics (FPS, latency)

    🎥 Video Integration
    -> OneDrive video support
    -> Seamless video sharing in canvas
    -> Real-time video playback synchronization
    -> Collaborative video annotation
    -> Support for multiple video formats

🧩 Tech Stack
| Layer                  | Technology                         |
| -----------------------| ---------------------------------- |
| Frontend               | HTML5, CSS3, Vanilla JavaScript    |
| Backend                | Node.js, Express.js                |
| Realtime Communication | Socket.io (WebSockets)             |
| Data Format            | JSON (for operation serialization) |
| Optional Storage       | Redis / Local File Snapshot        |
| Video Integration      | OneDrive SDK, HTML5 Video API      |


📹 Video Links & Resources
To add a video from OneDrive, use one of these methods:

1. Direct OneDrive Sharing Link:
   ```
   https://onedrive.live.com/embed?cid=YOUR_CID&resid=YOUR_RESID&authkey=YOUR_AUTH_KEY
   ```

2. Using the "Add Video from OneDrive" button in the application:
   - Click the "Add Video" button in the toolbar
   - Select your video from OneDrive
   - The video will be automatically embedded in the canvas

Project Demo Video:
- [Watch Project Demo](https://amritacampusamaravati-my.sharepoint.com/:v:/g/personal/av_en_u4aie22123_av_students_amrita_edu/EUM9l2sR2t5Li7ICoomIK04B8viOtjJRutYFiQ35j6jJUg?nav=eyJyZWZlcnJhbEluZm8iOnsicmVmZXJyYWxBcHAiOiJPbmVEcml2ZUZvckJ1c2luZXNzIiwicmVmZXJyYWxBcHBQbGF0Zm9ybSI6IldlYiIsInJlZmVycmFsTW9kZSI6InZpZXciLCJyZWZlcnJhbFZpZXciOiJNeUZpbGVzTGlua0NvcHkifX0&e=BwI0ce)

Note: The video is hosted on Amrita University's SharePoint. You may need appropriate permissions to view it.


