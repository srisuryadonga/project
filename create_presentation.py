import collections 
import collections.abc
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN

def create_deck():
    prs = Presentation()
    
    # Slide dimensions: 16:9 widescreen layout
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    
    # Color palette matching Quantum Resume Cosmic Dark
    c_bg = RGBColor(10, 8, 22)
    c_text_main = RGBColor(243, 244, 246)
    c_text_muted = RGBColor(156, 163, 175)
    c_accent_indigo = RGBColor(99, 102, 241)
    c_accent_teal = RGBColor(6, 182, 212)
    
    # Slides structure containing conversational speaker scripts
    slides_data = [
        {
            "title": "Quantum Resume: Reimagining the Resume",
            "subtitle": "A Dynamic Workspace Where Physics Meets Professionalism",
            "bullets": [
                "An interactive website to build professional resumes.",
                "No more boring sheets: makes designing your resume fun.",
                "Choose between Cosmic Dark and Studio Light modes."
            ],
            "notes": "Hello everyone! Resumes are usually flat, boring, and a chore to make. We spend hours typing in standard templates, hoping the layout doesn’t break. We wanted to ask a fun question: What if your resume was alive? What if the sections could float, bounce, and react to your mouse, but snap back perfectly when you are ready to apply? Welcome to Quantum Resume, an interactive resume builder that makes job prep engaging."
        },
        {
            "title": "The Two Sides of the App",
            "subtitle": "Form Inputs and Interactive Physics Sandbox",
            "bullets": [
                "Builder Mode: Fill out simple form boxes for experience, education, and skills.",
                "Instant Updates: Form edits show up on the paper preview immediately.",
                "Interactive Sandbox: Click 'Anti-Gravity' to release sections into a weightless float zone."
            ],
            "notes": "Quantum Resume has two simple modes. On the left side, it is a standard builder. You type in your details, select clean fonts, and export a clean PDF. On the right side, you can toggle 'Anti-Gravity'. The columns turn into physical boxes. They float, spin, and bounce in a weightless virtual space. It gives you a satisfying playground to play with and relax while building your profile."
        },
        {
            "title": "ATS Score Analyzer",
            "subtitle": "Real-time Feedback Checklist",
            "bullets": [
                "Header Progress Circle: Displays your resume strength from 0% to 100%.",
                "Inline Suggestions Card: Displays helpful hints right below the form inputs.",
                "Real-time checklist: Tells you exactly what to write, check, and fix."
            ],
            "notes": "We want this tool to actually help you get hired. So we built the ATS Score Analyzer. In the header, a circular badge shows your score. To make it super simple, we added a checklist at the bottom of the forms. As you type, the checklist updates in real-time. It suggests contact details, points out missing skills, and checks if you are using strong action words like 'designed' or 'optimized'. Typing in changes increases your score instantly."
        },
        {
            "title": "Anti-Gravity & Cosmic Gravity",
            "subtitle": "Simulated Weightlessness and Mouse Attraction",
            "bullets": [
                "Float Your Resume: Sections detach and float around the screen like they are in outer space.",
                "Play with Your Profile: Grab and throw blocks around with your mouse.",
                "Make Your Own Black Hole: Click and hold to pull all the floating sections towards your cursor."
            ],
            "notes": "Let's talk about the physics. When you click Anti-Gravity, the resume columns detach from the grid. They float and bounce in weightless space. You can grab and throw these blocks around using your mouse. But we also added a Black Hole Attractor! If you click and hold the mouse on empty space, it pulls all the floating columns toward your cursor. You can swirl and swing your experience blocks in space orbits."
        },
        {
            "title": "Sensory Upgrades: Sparks & Audio",
            "subtitle": "Visual Sparks and Web Audio Synthesizer",
            "bullets": [
                "Visual Sparks: Watch glowing cyan sparks fly whenever columns bump into each other.",
                "Pop Sound Effects: Plays custom electronic click sounds on impacts.",
                "Volume Control: Quickly mute or unmute the sounds using the volume icon."
            ],
            "notes": "To make the physics mode feel super satisfying, we added stardust sparks and electronic sounds. When columns bump into each other, they emit glowing space particles that fade away. At the same time, a built-in synth plays click sounds. Faster bumps create higher clicks, while slow ones make soft pops. You can easily mute the sounds using the volume button in the header."
        },
        {
            "title": "Under the Hood",
            "subtitle": "Simple Jargon-free Web Stack Technologies",
            "bullets": [
                "Standard Web Stack: Uses standard HTML, CSS, and Javascript—no installations required.",
                "Matter.js Physics: Computes the weightless movement and boundaries.",
                "Spring Snapping: Invisible rubber bands smoothly pull blocks home without overlapping."
            ],
            "notes": "How does this work behind the scenes? We used standard HTML and CSS for the visual layout. Matter.js is a library that runs the physics inside your browser. The sound pops are generated on-the-fly using standard Javascript audio math. Finally, when you click Snap to Layout, it uses spring calculations—acting like invisible rubber bands—to smoothly draw columns back to the resume page without overlapping."
        },
        {
            "title": "Conclusion & Live Demonstration",
            "subtitle": "Utility and Play in Harmony",
            "bullets": [
                "Makes writing a resume engaging instead of a chore.",
                "Retains 100% professional utility for job applications.",
                "Now, let's open the live application for a demonstration."
            ],
            "notes": "To wrap up, Quantum Resume shows that web pages don't have to be static. They can be interactive, playful, and fun, while still serving a professional purpose. Now, let’s run a live demonstration of the gravity well, the audio clicks, and watch the snap animation!"
        },
        {
            "title": "Thank You!",
            "subtitle": "Questions & Answers Session",
            "bullets": [
                "Questions & Answers: Open floor for any queries.",
                "Source Code: Project committed and pushed to GitHub.",
                "Test Live: Try the resume builder at port 8080."
            ],
            "notes": "Thank you so much for listening today! I wanted to show that even standard professional tools can be made fun, interactive, and memorable. I would love to hear your thoughts and answer any questions you might have about the physics math, the audio generator, or the ATS checks. Thank you!"
        }
    ]

    blank_layout = prs.slide_layouts[6]
    for s_idx, data in enumerate(slides_data):
        slide = prs.slides.add_slide(blank_layout)
        
        # Slide Background fill (RGB Cosmic Dark Color)
        background = slide.background
        fill = background.fill
        fill.solid()
        fill.fore_color.rgb = c_bg
        
        # Text Box: Slide index indicator
        tx_num = slide.shapes.add_textbox(Inches(0.75), Inches(0.5), Inches(4.0), Inches(0.4))
        tf_num = tx_num.text_frame
        tf_num.word_wrap = True
        p_num = tf_num.paragraphs[0]
        p_num.text = f"Slide {s_idx + 1} of {len(slides_data)}"
        p_num.font.name = "Arial"
        p_num.font.size = Pt(11)
        p_num.font.bold = True
        p_num.font.color.rgb = c_accent_teal
        
        # Text Box: Slide Title
        tx_title = slide.shapes.add_textbox(Inches(0.75), Inches(0.9), Inches(11.833), Inches(1.5))
        tf_title = tx_title.text_frame
        tf_title.word_wrap = True
        p_title = tf_title.paragraphs[0]
        p_title.text = data["title"]
        p_title.font.name = "Arial"
        p_title.font.size = Pt(36)
        p_title.font.bold = True
        p_title.font.color.rgb = c_text_main
        
        # Text Box: Slide Subtitle
        p_sub = tf_title.add_paragraph()
        p_sub.text = data["subtitle"]
        p_sub.font.name = "Arial"
        p_sub.font.size = Pt(18)
        p_sub.font.color.rgb = c_text_muted
        p_sub.space_before = Pt(8)
        
        # Text Box: Bullet Points
        tx_bullets = slide.shapes.add_textbox(Inches(0.75), Inches(2.6), Inches(7.5), Inches(4.0))
        tf_bullets = tx_bullets.text_frame
        tf_bullets.word_wrap = True
        
        for i, bullet in enumerate(data["bullets"]):
            p_b = tf_bullets.paragraphs[0] if i == 0 else tf_bullets.add_paragraph()
            p_b.text = "•  " + bullet
            p_b.font.name = "Arial"
            p_b.font.size = Pt(18)
            p_b.font.color.rgb = c_text_main
            p_b.space_after = Pt(14)
            p_b.level = 0
            
        # Visual Demonstration Card
        left = Inches(8.5)
        top = Inches(2.6)
        width = Inches(4.0)
        height = Inches(4.0)
        shape = slide.shapes.add_shape(
            1,
            left, top, width, height
        )
        shape.fill.solid()
        shape.fill.fore_color.rgb = RGBColor(14, 11, 35)
        shape.line.color.rgb = c_accent_indigo
        shape.line.width = Pt(1.5)
        
        # Add visual label inside demonstration box
        tf_shape = shape.text_frame
        tf_shape.word_wrap = True
        p_sh = tf_shape.paragraphs[0]
        p_sh.text = "[ Visual Demonstration Panel ]"
        p_sh.font.name = "Arial"
        p_sh.font.size = Pt(14)
        p_sh.font.bold = True
        p_sh.font.color.rgb = c_accent_teal
        p_sh.alignment = PP_ALIGN.CENTER
        
        p_sh2 = tf_shape.add_paragraph()
        p_sh2.text = "\nThis slide represents details from the live resume workspace."
        p_sh2.font.name = "Arial"
        p_sh2.font.size = Pt(12)
        p_sh2.font.color.rgb = c_text_muted
        p_sh2.alignment = PP_ALIGN.CENTER
        
        # Add Speaker Notes directly into slide presentation data
        notes_slide = slide.notes_slide
        text_frame = notes_slide.notes_text_frame
        text_frame.text = data["notes"]
        
    prs.save("Quantum_Resume_Presentation.pptx")
    print("PowerPoint presentation successfully saved as 'Quantum_Resume_Presentation.pptx'!")

if __name__ == "__main__":
    create_deck()
