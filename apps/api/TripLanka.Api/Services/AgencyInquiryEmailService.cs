using System.Net;
using System.Net.Mail;

namespace TripLanka.Api.Services;

public class AgencyInquiryEmailService(IConfiguration configuration)
{
    public bool IsConfigured => !string.IsNullOrWhiteSpace(configuration["Smtp:Host"]) &&
        !string.IsNullOrWhiteSpace(configuration["Smtp:From"] ?? configuration["Smtp:User"]);

    public async Task<(bool AgencySent, bool OperationsSent)> SendAsync(
        string agencyEmail, string subject, string message)
    {
        if (!IsConfigured) return (false, false);
        var agencySent = await SendOneAsync(agencyEmail, subject, message);
        var operationsEmail = configuration["Smtp:OperationsEmail"] ?? configuration["Smtp:From"] ?? configuration["Smtp:User"]!;
        var operationsSent = await SendOneAsync(operationsEmail, subject, message);
        return (agencySent, operationsSent);
    }

    private async Task<bool> SendOneAsync(string recipient, string subject, string message)
    {
        try
        {
            var host = configuration["Smtp:Host"]!;
            var from = configuration["Smtp:From"] ?? configuration["Smtp:User"]!;
            var port = int.TryParse(configuration["Smtp:Port"], out var configuredPort) ? configuredPort : 587;
            using var client = new SmtpClient(host, port)
            {
                EnableSsl = true,
                Credentials = new NetworkCredential(configuration["Smtp:User"], configuration["Smtp:Password"])
            };
            using var mail = new MailMessage(from, recipient) { Subject = subject, Body = message };
            await client.SendMailAsync(mail);
            return true;
        }
        catch (SmtpException) { return false; }
        catch (FormatException) { return false; }
    }
}
