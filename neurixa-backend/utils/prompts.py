def disease_explanation_prompt(disease: str, severity: str, patient_age: int = 30) -> str:
    return f"""
    You are a medical AI assistant. The patient (age {patient_age}) has been predicted to have '{disease}' with a severity of '{severity}'.
    Provide a brief, clear explanation of this condition, common causes, and general advice.
    Keep the response under 100 words. Do not prescribe medication.
    """

def scan_report_prompt(scan_type: str, ml_findings: list) -> str:
    findings_str = ", ".join(ml_findings)
    return f"""
    A '{scan_type}' scan showed the following findings: {findings_str}.
    Provide a brief, plain-English summary of what this means for the patient.
    """

def interaction_explanation_prompt(interaction_list: list) -> str:
    interactions_str = "\n".join([f"- {i.drug_a} + {i.drug_b}: {i.mechanism} (Severity: {i.severity.value})" for i in interaction_list])
    return f"""
    The following drug interactions were detected:
    {interactions_str}
    Provide a clinical summary of the risks and what the patient should do.
    """

def recommendation_prompt(context: str, patient_query: str) -> str:
    return f"""
    Based on the following medical guidelines context:
    {context}
    
    Answer the patient's question: {patient_query}
    Keep it concise and medical-grade.
    """
