from django import forms


class CodeAnalyzerForm(forms.Form):
    student_id = forms.CharField(
        max_length=50,
        required=False,
        initial="EMSI-2024-001",
        label="ID Étudiant",
        widget=forms.TextInput(attrs={
            "placeholder": "ex: EMSI-2024-042",
            "class": "w-full bg-slate-800 border border-slate-600 text-slate-100 "
                     "rounded-lg px-4 py-2 focus:outline-none focus:border-cyan-400 "
                     "focus:ring-1 focus:ring-cyan-400 transition-colors",
        }),
    )

    source_code = forms.CharField(
        label="Code source Java",
        widget=forms.Textarea(attrs={
            "rows": 22,
            "placeholder": "// Collez votre code Java ici...\npublic class Example {\n    \n}",
            "class": "w-full bg-slate-900 border border-slate-600 text-slate-100 font-mono "
                     "text-sm rounded-lg px-4 py-3 focus:outline-none focus:border-cyan-400 "
                     "focus:ring-1 focus:ring-cyan-400 transition-colors resize-none "
                     "leading-relaxed",
            "spellcheck": "false",
            "autocomplete": "off",
            "autocorrect": "off",
            "autocapitalize": "off",
        }),
    )
